import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { RecipeListPage } from '../pages/RecipeListPage';

vi.mock('../api/recipes', () => ({ getLastMade: async () => [], getRecipes: async () => [] }));

let isStandalone: boolean;

beforeEach(() => {
  isStandalone = false;
  // jsdom kent matchMedia niet.
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(display-mode: standalone)' && isStandalone,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  act(() => void window.dispatchEvent(new Event('appinstalled')));
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function renderList() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter>
          <RecipeListPage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
  await screen.findByText('Geen recepten gevonden.');
}

/** Zoals Chrome aanbiedt om de app te installeren. */
function offerInstall(prompt = vi.fn().mockResolvedValue({ outcome: 'accepted' })) {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
  act(() => void window.dispatchEvent(event));
  return { event, prompt };
}

const queryButton = () => screen.queryByRole('button', { name: 'App installeren' });

it('toont de knop niet als de browser installeren niet aanbiedt', async () => {
  await renderList();
  expect(queryButton()).not.toBeInTheDocument();
});

it('opent de installatievraag van een aanbod van voor het openen van de lijst', async () => {
  const { event, prompt } = offerInstall();
  await renderList();
  expect(event.defaultPrevented).toBe(true);
  await act(async () => fireEvent.click(queryButton()!));

  expect(prompt).toHaveBeenCalledOnce();
  expect(queryButton()).not.toBeInTheDocument();
});

it('toont geen foutmelding na afwijzen, en de knop weer bij een nieuw aanbod', async () => {
  await renderList();
  offerInstall(vi.fn().mockResolvedValue({ outcome: 'dismissed' }));
  await act(async () => fireEvent.click(queryButton()!));

  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(queryButton()).not.toBeInTheDocument();
  offerInstall();
  expect(queryButton()).toBeInTheDocument();
});

it('toont geen foutmelding als de browser de vraag niet kan tonen', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  await renderList();
  offerInstall(vi.fn().mockRejectedValue(new DOMException('geweigerd', 'NotAllowedError')));
  await act(async () => fireEvent.click(queryButton()!));

  expect(warn).toHaveBeenCalledOnce();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('verbergt de knop zodra de app geïnstalleerd is, ook via het menu van de browser', async () => {
  await renderList();
  offerInstall();
  expect(queryButton()).toBeInTheDocument();
  act(() => void window.dispatchEvent(new Event('appinstalled')));

  expect(queryButton()).not.toBeInTheDocument();
});

it('toont de knop niet in de geïnstalleerde app', async () => {
  isStandalone = true;
  await renderList();
  offerInstall();
  expect(queryButton()).not.toBeInTheDocument();
});
