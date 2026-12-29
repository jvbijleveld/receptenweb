import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMadeSummary, getRecipe, markRecipeAsMade } from '../api/recipes';
import { AuthProvider } from '../auth/AuthContext';
import { setStoredToken } from '../auth/tokenStorage';
import { idToken } from '../test/idToken';
import type { Recipe } from '../types/recipe';
import { AppRoutes } from '../router';
import { useIsSpread } from '../hooks/useIsSpread';
import { formatRecipeText } from '../utils/shareRecipe';
import { RecipeDetailLayout } from './RecipeDetailLayout';

vi.mock('../api/recipes', () => ({
  getMadeSummary: vi.fn(),
  getRecipe: vi.fn(),
  markRecipeAsMade: vi.fn(),
}));
// jsdom kent matchMedia niet.
vi.mock('../hooks/useIsSpread', () => ({ useIsSpread: vi.fn() }));

const recipe: Recipe = {
  id: 'abc',
  name: 'Risotto',
  description: '',
  serves: 2,
  createdBy: 'kok@example.com',
  instructions: [],
};

beforeEach(() => {
  vi.mocked(useIsSpread).mockReturnValue(false);
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  vi.mocked(getRecipe).mockResolvedValue(recipe);
  vi.mocked(getMadeSummary).mockResolvedValue({ count: 0, lastMadeAt: null });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  Reflect.deleteProperty(navigator, 'share');
  Reflect.deleteProperty(navigator, 'clipboard');
  vi.restoreAllMocks();
});

const detailRoute = (
  <Routes>
    <Route path="/recipes/:recipeId" element={<RecipeDetailLayout />} />
  </Routes>
);

async function renderAs(email: string, path = '/recipes/abc', routes = detailRoute) {
  setStoredToken(idToken(email));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          {routes}
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
  await screen.findByRole('heading', { name: 'Risotto' });
}

it('toont een melding als markeren als gekookt mislukt', async () => {
  vi.mocked(markRecipeAsMade).mockRejectedValue(new Error('stuk'));
  await renderAs('gast@example.com');
  fireEvent.click(screen.getByRole('button', { name: 'Gekookt!' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('niet als gekookt markeren');
});

it('toont Bewerken aan de eigenaar', async () => {
  await renderAs('kok@example.com');
  expect(screen.getByRole('link', { name: 'Bewerken' })).toBeInTheDocument();
});

it('verbergt Bewerken voor anderen', async () => {
  await renderAs('gast@example.com');
  expect(screen.queryByRole('link', { name: 'Bewerken' })).not.toBeInTheDocument();
});

it.each([
  { tab: 'instructions', text: /Ei \(2\), Peper$/ },
  { tab: 'shopping-list', text: 'Peper' },
])('toont ingrediënten zonder eenheid op $tab', async ({ tab, text }) => {
  vi.mocked(getRecipe).mockResolvedValue({
    id: 'abc',
    name: 'Risotto',
    description: '',
    serves: 2,
    instructions: [
      {
        step: 1,
        action: 'COOK',
        description: '',
        duration: 0,
        appliance: '',
        ingredients: [
          { ingredientName: 'Ei', amount: 2, unit: null },
          { ingredientName: 'Peper', amount: null, unit: null },
        ],
      },
    ],
  });
  await renderAs('kok@example.com', `/recipes/abc/${tab}`, <AppRoutes />);
  expect(screen.getByText(text)).toBeInTheDocument();
});

describe('Delen', () => {
  /** jsdom kent het deelmenu en het klembord niet. */
  function stubNavigator(name: 'share' | 'clipboard', value: unknown) {
    Object.defineProperty(navigator, name, { value, configurable: true });
  }

  function clickShare() {
    fireEvent.click(screen.getByRole('button', { name: 'Delen' }));
  }

  function queryOptions() {
    return screen.queryByRole('group', { name: 'Delen via' });
  }

  it.each([
    { layout: "twee pagina's", isSpread: true, email: 'kok@example.com' },
    { layout: "twee pagina's", isSpread: true, email: 'gast@example.com' },
    { layout: 'tabs', isSpread: false, email: 'kok@example.com' },
    { layout: 'tabs', isSpread: false, email: 'gast@example.com' },
  ])('toont de knop met $layout aan $email', async ({ isSpread, email }) => {
    vi.mocked(useIsSpread).mockReturnValue(isSpread);
    await renderAs(email);

    expect(screen.queryByRole('navigation') === null).toBe(isSpread);
    expect(screen.getByRole('button', { name: 'Delen' })).toBeInTheDocument();
  });

  it('opent het deelmenu met de receptnaam en het recept', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stubNavigator('share', share);
    await renderAs('gast@example.com');
    await act(async () => clickShare());

    expect(share).toHaveBeenCalledExactlyOnceWith({
      title: 'Risotto',
      text: formatRecipeText(recipe),
    });
    expect(queryOptions()).not.toBeInTheDocument();
  });

  it('toont niets als de gebruiker het deelmenu sluit', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('gesloten', 'AbortError'));
    stubNavigator('share', share);
    await renderAs('gast@example.com');
    await act(async () => clickShare());

    expect(share).toHaveBeenCalled();
    expect(queryOptions()).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    { afloop: 'delen', result: () => Promise.resolve() },
    {
      afloop: 'sluiten',
      result: () => Promise.reject(new DOMException('gesloten', 'AbortError')),
    },
  ])('negeert een tweede klik tijdens het delen, en werkt weer na $afloop', async ({ result }) => {
    let finishFirst = () => {};
    const first = new Promise<void>((resolve) => {
      finishFirst = () => resolve(result());
    });
    const share = vi
      .fn()
      .mockReturnValueOnce(first)
      // Zo weigert de browser een tweede aanroep zolang de eerste nog loopt.
      .mockRejectedValueOnce(new DOMException('bezig', 'InvalidStateError'))
      .mockRejectedValueOnce(new DOMException('geweigerd', 'NotAllowedError'));
    stubNavigator('share', share);
    await renderAs('gast@example.com');
    await act(async () => clickShare());
    await act(async () => clickShare());
    expect(queryOptions()).not.toBeInTheDocument();

    await act(async () => finishFirst());
    expect(queryOptions()).not.toBeInTheDocument();

    await act(async () => clickShare());
    expect(share).toHaveBeenCalledTimes(3);
    expect(queryOptions()).toBeInTheDocument();
  });

  it('toont de keuzes als het deelmenu niet opent, en verbergt ze bij nog een klik', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('geweigerd', 'NotAllowedError'));
    stubNavigator('share', share);
    await renderAs('gast@example.com');
    clickShare();

    const options = within(await screen.findByRole('group', { name: 'Delen via' }));
    expect(options.getByRole('link', { name: 'WhatsApp' })).toBeInTheDocument();
    expect(options.getByRole('link', { name: 'E-mail' })).toBeInTheDocument();
    expect(options.getByRole('button', { name: 'Kopiëren' })).toBeInTheDocument();

    await act(async () => clickShare());
    expect(queryOptions()).not.toBeInTheDocument();
    expect(share).toHaveBeenCalledOnce();
  });

  it('toont en verbergt de keuzes zonder deelmenu', async () => {
    await renderAs('gast@example.com');
    const button = screen.getByRole('button', { name: 'Delen' });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    clickShare();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const options = within(screen.getByRole('group', { name: 'Delen via' }));
    expect(options.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'WhatsApp',
      'E-mail',
    ]);
    expect(options.getByRole('button', { name: 'Kopiëren' })).toBeInTheDocument();

    clickShare();
    expect(queryOptions()).not.toBeInTheDocument();
  });

  it('linkt naar WhatsApp in een nieuw tabblad en naar een nieuwe e-mail', async () => {
    await renderAs('gast@example.com');
    clickShare();
    const whatsApp = screen.getByRole('link', { name: 'WhatsApp' });

    expect(whatsApp).toHaveAttribute('href', 'https://wa.me/?text=Risotto%0AVoor%202%20personen');
    expect(whatsApp).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: 'E-mail' })).toHaveAttribute(
      'href',
      'mailto:?subject=Risotto&body=Risotto%0D%0AVoor%202%20personen',
    );
  });

  it('kopieert het recept en meldt dat', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator('clipboard', { writeText });
    await renderAs('gast@example.com');
    clickShare();
    expect(screen.queryByText('Gekopieerd')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Kopiëren' }));

    expect(await screen.findByText('Gekopieerd')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(formatRecipeText(recipe));
  });

  it('toont een foutmelding als kopiëren mislukt', async () => {
    stubNavigator('clipboard', { writeText: vi.fn().mockRejectedValue(new Error('geweigerd')) });
    await renderAs('gast@example.com');
    clickShare();
    fireEvent.click(screen.getByRole('button', { name: 'Kopiëren' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Kon het recept niet kopiëren');
    expect(screen.queryByText('Gekopieerd')).not.toBeInTheDocument();
  });
});
