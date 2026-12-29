import type { ReactNode } from 'react';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { getStoredToken, setStoredToken } from '../auth/tokenStorage';
import { createQueryClient } from '../queryClient';
import { AppRoutes } from '../router';
import { idToken } from '../test/idToken';
import type { Recipe } from '../types/recipe';

const KOK = 'kok@example.com';
const GAST = 'gast@example.com';
const OFFLINE_NOTICE = 'Je bent offline. Je ziet bewaarde recepten.';
const NOT_AVAILABLE = 'Dit recept is niet offline beschikbaar.';

let nextLogin: string;

vi.mock('@react-oauth/google', () => ({
  GoogleOAuthProvider: ({ children }: { children: ReactNode }) => children,
  GoogleLogin: ({ onSuccess }: { onSuccess: (response: object) => void }) => (
    <button onClick={() => onSuccess({ credential: nextLogin })}>Google</button>
  ),
}));
// jsdom kent matchMedia niet.
vi.mock('../hooks/useIsSpread', () => ({ useIsSpread: () => false }));

function makeRecipe(id: string, name: string): Recipe {
  return {
    id,
    name,
    description: `Zo maak je ${name}`,
    serves: 2,
    createdBy: KOK,
    instructions: [
      {
        step: 1,
        action: 'CUT',
        description: 'Snij de ui',
        duration: 0,
        appliance: '',
        ingredients: [{ ingredientName: 'Ui', amount: 1, unit: 'PIECE' }],
      },
    ],
  };
}

/** Wat de nep-API weet. Is die niet bereikbaar, dan mislukt elk verzoek, net als zonder internet. */
let recipes: Recipe[];
let isApiReachable: boolean;
let rejectedToken: string | null;
const fetchMock = vi.fn<typeof fetch>();

function answer(path: string, method = 'GET'): Response {
  const id = path.split('/')[2];
  const recipe = recipes.find((candidate) => candidate.id === id);
  if (path === '/recipe') return Response.json(recipes.map((item) => ({ ...item, instructions: null })));
  if (path === '/recipe/last-made') return Response.json([]);
  if (!recipe) return new Response(null, { status: 404 });
  if (method === 'DELETE') {
    recipes = recipes.filter((candidate) => candidate !== recipe);
    return new Response(null, { status: 204 });
  }
  if (path.endsWith('/made')) return Response.json({ count: 3, lastMadeAt: '2026-12-01T18:00:00' });
  return Response.json(recipe);
}

async function fakeApi(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!isApiReachable) throw new TypeError('Failed to fetch');
  const token = new Headers(init?.headers).get('Authorization')?.replace('Bearer ', '');
  if (!token || token === rejectedToken) return new Response(null, { status: 401 });
  return answer(String(input).slice(String(input).indexOf('/recipe')), init?.method);
}

function setOnline(isOnline: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);
  isApiReachable = isOnline;
  act(() => {
    window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'));
  });
}

let goBack: () => void;

/** De terugknop van de browser. */
function BackButton() {
  const navigate = useNavigate();
  goBack = () => navigate(-1);
  return null;
}

/** Start de app helemaal opnieuw; alleen wat op het toestel staat, blijft over. */
function startApp(path = '/') {
  cleanup();
  render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
          <BackButton />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

const click = (name: string | RegExp) => fireEvent.click(screen.getAllByRole('button', { name })[0]);
const follow = (name: string | RegExp) => fireEvent.click(screen.getByRole('link', { name }));
const writes = () => fetchMock.mock.calls.filter(([, init]) => init?.method !== 'GET');
const storedText = () => JSON.stringify(Object.entries(localStorage));

/** Opent een recept met internet, zodat het bewaard wordt. */
async function openOnline(name: string, id = 'abc') {
  startApp(`/recipes/${id}/description`);
  await screen.findByText(/3 keer gekookt/);
  expect(screen.getByRole('heading', { name })).toBeInTheDocument();
}

beforeAll(() => {
  // jsdom kent de modale dialoog niet volledig.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});

beforeEach(() => {
  recipes = [makeRecipe('abc', 'Risotto'), makeRecipe('def', 'Paella')];
  isApiReachable = true;
  rejectedToken = null;
  nextLogin = idToken(KOK, 'nieuw');
  setStoredToken(idToken(KOK));
  fetchMock.mockReset().mockImplementation(fakeApi);
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'share');
  localStorage.clear();
  onlineManager.setOnline(true);
});

describe('offline lezen', () => {
  it('toont na opnieuw starten de laatst opgehaalde lijst', async () => {
    startApp();
    await screen.findByText('Alles is pas nog gekookt of net toegevoegd.');
    setOnline(false);
    startApp();

    expect(screen.getByRole('link', { name: /Risotto/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Paella/ })).toBeInTheDocument();
    expect(screen.getByText('Alles is pas nog gekookt of net toegevoegd.')).toBeInTheDocument();
    expect(screen.getByText(OFFLINE_NOTICE)).toBeInTheDocument();
    expect(screen.queryByText(/Kon .*recepten niet laden/)).not.toBeInTheDocument();
  });

  it('legt uit dat er nog geen lijst bewaard is', () => {
    setOnline(false);
    startApp();

    expect(screen.getByText('De receptenlijst is niet offline beschikbaar.')).toBeInTheDocument();
    expect(screen.queryByText('Recepten laden…')).not.toBeInTheDocument();
  });

  it('meldt met internet dat de lijst niet geladen kon worden', async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 403 }));
    startApp();

    expect(await screen.findByText('Kon recepten niet laden.')).toBeInTheDocument();
  });

  it('toont na opnieuw starten een geopend recept volledig, met kookstand en delen', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    await openOnline('Risotto');
    setOnline(false);
    startApp('/recipes/abc/description');

    expect(screen.getByText('Zo maak je Risotto')).toBeInTheDocument();
    expect(screen.getByText(/3 keer gekookt/)).toBeInTheDocument();
    follow('Instructies');
    expect(await screen.findByText(/Snij de ui/)).toBeInTheDocument();
    follow('Boodschappen');
    expect(await screen.findByText(/^Ui/)).toBeInTheDocument();

    await act(async () => click('Delen'));
    expect(share).toHaveBeenCalledWith({
      title: 'Risotto',
      text: expect.stringContaining('Snij de ui'),
    });
    click('Koken');
    expect(screen.getByRole('heading', { name: 'Stap 1 van 1' })).toBeInTheDocument();
  });

  it('meldt dat een recept niet bewaard is, met een link naar de lijst', async () => {
    await openOnline('Risotto');
    setOnline(false);
    startApp('/recipes/def');

    expect(await screen.findByText(NOT_AVAILABLE)).toBeInTheDocument();
    follow('← Recepten');
    expect(await screen.findByRole('heading', { name: 'Recepten' })).toBeInTheDocument();
  });

  it('toont en verbergt de melding zonder herladen, en haalt daarna de actuele gegevens op', async () => {
    await openOnline('Risotto');
    expect(screen.queryByText(OFFLINE_NOTICE)).not.toBeInTheDocument();
    setOnline(false);
    expect(screen.getByText(OFFLINE_NOTICE)).toBeInTheDocument();

    recipes = [makeRecipe('abc', 'Risotto met ui')];
    setOnline(true);
    expect(screen.queryByText(OFFLINE_NOTICE)).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Risotto met ui' })).toBeInTheDocument();
  });

  it('haalt een niet bewaard recept op zodra er na een start zonder internet weer verbinding is', async () => {
    setOnline(false);
    startApp('/recipes/abc/description');
    expect(await screen.findByText(NOT_AVAILABLE)).toBeInTheDocument();
    setOnline(true);

    expect(await screen.findByRole('heading', { name: 'Risotto' })).toBeInTheDocument();
  });

  it('houdt bewaarde recepten leesbaar als alleen de API onbereikbaar is', async () => {
    await openOnline('Risotto');
    isApiReachable = false;
    startApp('/recipes/abc/description');

    expect(screen.getByRole('heading', { name: 'Risotto' })).toBeInTheDocument();
    await waitFor(() => expect(fetchMock.mock.lastCall?.[1]?.method).toBe('GET'));
    expect(screen.getByRole('heading', { name: 'Risotto' })).toBeInTheDocument();
    expect(screen.queryByText(OFFLINE_NOTICE)).not.toBeInTheDocument();
  });

  it('vervangt met internet een bewaarde versie door de actuele', async () => {
    await openOnline('Risotto');
    recipes = [makeRecipe('abc', 'Risotto met ui')];
    startApp('/recipes/abc/description');

    expect(await screen.findByRole('heading', { name: 'Risotto met ui' })).toBeInTheDocument();
    await waitFor(() => expect(storedText()).toContain('Risotto met ui'));
  });

  it('bewaart geen recept dat de pagina niet kan tonen', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    recipes = [{ ...makeRecipe('abc', 'Risotto'), instructions: null as never }];
    startApp('/recipes/abc/shopping-list');
    expect(await screen.findByText('Er ging iets mis')).toBeInTheDocument();

    recipes = [makeRecipe('abc', 'Risotto')];
    startApp('/recipes/abc/shopping-list');
    expect(await screen.findByRole('heading', { name: 'Risotto' })).toBeInTheDocument();
  });
});

describe('verwijderde recepten', () => {
  it('vergeet een recept na een 404 van de API', async () => {
    startApp();
    await screen.findByRole('link', { name: /Risotto/ });
    await openOnline('Risotto');
    recipes = [makeRecipe('def', 'Paella')];
    startApp('/recipes/abc/description');

    expect(await screen.findByText('Kon dit recept niet laden.')).toBeInTheDocument();
    expect(storedText()).not.toContain('Risotto');
    expect(storedText()).toContain('Paella');
  });

  it('laat iemand die al kookt doorgaan met een recept dat intussen verwijderd is', async () => {
    await openOnline('Risotto');
    click('Koken');
    recipes = [];
    setOnline(false);
    setOnline(true);
    await waitFor(() => expect(storedText()).not.toContain('Risotto'));

    expect(screen.getByRole('heading', { name: 'Stap 1 van 1' })).toBeInTheDocument();
    click('Stoppen met koken');
    expect(await screen.findByText('Kon dit recept niet laden.')).toBeInTheDocument();
  });

  it('vergeet een recept na zelf verwijderen, ook in het geheugen', async () => {
    await openOnline('Risotto');
    follow('Bewerken');
    await screen.findByDisplayValue('Risotto');
    click('Recept verwijderen');
    expect(await screen.findByRole('link', { name: /Paella/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Risotto/ })).not.toBeInTheDocument();
    expect(storedText()).not.toContain('Risotto');

    setOnline(false);
    act(() => goBack());
    expect(await screen.findByText(NOT_AVAILABLE)).toBeInTheDocument();
    startApp('/recipes/abc');
    expect(await screen.findByText(NOT_AVAILABLE)).toBeInTheDocument();
  });
});

describe('offline wijzigen', () => {
  it('meldt bij "Gekookt!" meteen dat er internet nodig is en probeert het later niet alsnog', async () => {
    await openOnline('Risotto');
    setOnline(false);
    click('Gekookt!');

    expect(await screen.findByRole('alert')).toHaveTextContent('Hiervoor heb je internet nodig.');
    expect(window.confirm).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Gekookt!' })).toBeEnabled();
    const callsBefore = fetchMock.mock.calls.length;
    setOnline(true);
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(callsBefore));
    expect(writes()).toHaveLength(0);
  });

  it('houdt bij opslaan en verwijderen de invoer vast en voert niets later uit', async () => {
    startApp('/recipes/abc/edit');
    fireEvent.change(await screen.findByDisplayValue('Risotto'), { target: { value: 'Soep' } });
    setOnline(false);

    click('Recept opslaan');
    const alerts = await screen.findAllByRole('alert');
    expect(alerts[0]).toHaveTextContent('Kon het recept niet opslaan. Hiervoor heb je internet nodig.');
    click('Recept verwijderen');
    expect(
      (await screen.findAllByText('Kon het recept niet verwijderen. Hiervoor heb je internet nodig.')).length,
    ).toBeGreaterThan(0);
    expect(window.confirm).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /…/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Naam')).toHaveValue('Soep');

    const callsBefore = fetchMock.mock.calls.length;
    setOnline(true);
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(callsBefore));
    expect(writes()).toHaveLength(0);
    expect(screen.getByLabelText('Naam')).toHaveValue('Soep');
  });

  it('meldt bij een nieuw recept dat er internet nodig is en houdt de invoer vast', async () => {
    startApp('/recipes/new');
    setOnline(false);
    fireEvent.change(screen.getByLabelText('Naam'), { target: { value: 'Soep' } });
    fireEvent.change(screen.getAllByLabelText('Beschrijving')[0], { target: { value: 'Lekker' } });
    fireEvent.change(screen.getAllByLabelText('Beschrijving')[1], { target: { value: 'Kook water' } });
    click('Recept opslaan');

    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent('Hiervoor heb je internet nodig.');
    expect(screen.getByLabelText('Naam')).toHaveValue('Soep');
    expect(writes()).toHaveLength(0);
  });

  it('begint het formulier met de actuele versie en niet met de bewaarde', async () => {
    await openOnline('Risotto');
    recipes = [makeRecipe('abc', 'Risotto met ui')];
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    fetchMock.mockImplementation(async (...request) => {
      await gate;
      return fakeApi(...request);
    });
    startApp('/recipes/abc/edit');
    expect(screen.getByText('Recept laden…')).toBeInTheDocument();
    expect(screen.queryByLabelText('Naam')).not.toBeInTheDocument();

    release();
    expect(await screen.findByLabelText('Naam')).toHaveValue('Risotto met ui');
  });

  it('legt offline uit waarom bewerken niet kan en laadt het formulier zodra het weer kan', async () => {
    await openOnline('Risotto');
    setOnline(false);
    follow('Bewerken');

    expect(await screen.findByText(/Bewerken kan alleen met internet/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Naam')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Terug naar recept' })).toBeInTheDocument();
    setOnline(true);
    expect(await screen.findByLabelText('Naam')).toHaveValue('Risotto');
  });
});

describe('inloggen en privacy', () => {
  it('vraagt pas opnieuw om in te loggen als de API weer bereikbaar is', async () => {
    await openOnline('Risotto');
    rejectedToken = getStoredToken();
    setOnline(false);
    startApp('/recipes/abc/description');
    expect(screen.getByRole('heading', { name: 'Risotto' })).toBeInTheDocument();
    expect(screen.queryByText('Je sessie is verlopen')).not.toBeInTheDocument();

    setOnline(true);
    expect(await screen.findByText('Je sessie is verlopen')).toBeInTheDocument();
    setOnline(false);
    expect(screen.queryByText('Je sessie is verlopen')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Risotto' })).toBeInTheDocument();
  });

  it('houdt recepten offline leesbaar als de app bij de dialoog is afgesloten', async () => {
    await openOnline('Risotto');
    rejectedToken = getStoredToken();
    startApp('/recipes/abc/description');
    await screen.findByText('Je sessie is verlopen');
    setOnline(false);
    startApp('/recipes/abc/description');

    expect(screen.getByRole('heading', { name: 'Risotto' })).toBeInTheDocument();
  });

  it('wist bij uitloggen alles van het toestel', async () => {
    await openOnline('Risotto');
    startApp();
    await screen.findByRole('link', { name: /Risotto/ });
    click('Uitloggen');
    expect(await screen.findByRole('button', { name: 'Google' })).toBeInTheDocument();
    expect(Object.keys(localStorage)).toEqual([]);

    setOnline(false);
    startApp('/recipes/abc');
    expect(await screen.findByText('Je bent offline. Inloggen heeft internet nodig.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Google' })).not.toBeInTheDocument();
  });

  it('bewaart geen antwoord dat na het uitloggen nog binnenkomt', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    fetchMock.mockImplementation(async (...request) => {
      const response = await fakeApi(...request);
      await gate;
      return response;
    });
    startApp();
    click('Uitloggen');
    await act(async () => release());
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

    expect(Object.keys(localStorage)).toEqual([]);
  });

  it('toont een ander die via de dialoog inlogt niets van de vorige gebruiker', async () => {
    await openOnline('Risotto');
    rejectedToken = getStoredToken();
    nextLogin = idToken(GAST);
    startApp('/recipes/abc/description');
    await screen.findByText('Je sessie is verlopen');
    fetchMock.mockImplementation(() => new Promise(() => {}));
    click('Google');

    expect(await screen.findByText('Recept laden…')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Risotto' })).not.toBeInTheDocument();
    expect(storedText()).not.toContain('Risotto');
  });

  it('houdt de bewaarde recepten als dezelfde gebruiker opnieuw inlogt', async () => {
    await openOnline('Risotto');
    rejectedToken = getStoredToken();
    startApp('/recipes/abc/description');
    await screen.findByText('Je sessie is verlopen');
    click('Google');

    await waitFor(() => expect(screen.queryByText('Je sessie is verlopen')).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Risotto' })).toBeInTheDocument();
    expect(storedText()).toContain('Risotto');
  });

  it('bewaart het token op één plek', async () => {
    await openOnline('Risotto');
    const token = getStoredToken()!;

    expect(storedText().split(token)).toHaveLength(2);
    expect(sessionStorage).toHaveLength(0);
    expect(document.cookie).toBe('');
  });
});
