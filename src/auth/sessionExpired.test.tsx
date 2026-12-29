import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, onSessionExpired } from '../api/client';
import { AppRoutes } from '../router';
import { idToken } from '../test/idToken';
import type { Recipe } from '../types/recipe';
import { AuthProvider } from './AuthContext';
import { getStoredToken, setStoredToken } from './tokenStorage';

const EMAIL = 'kok@example.com';
const OLD_TOKEN = idToken(EMAIL, 'oud');
const NEW_TOKEN = idToken(EMAIL, 'nieuw');

vi.mock('@react-oauth/google', () => ({
  GoogleOAuthProvider: ({ children }: { children: ReactNode }) => children,
  GoogleLogin: ({ onSuccess, onError }: { onSuccess: (r: object) => void; onError: () => void }) => (
    <>
      <button onClick={() => onSuccess({ credential: NEW_TOKEN })}>Google</button>
      <button onClick={onError}>Google mislukt</button>
    </>
  ),
}));
// jsdom kent matchMedia niet.
vi.mock('../hooks/useIsSpread', () => ({ useIsSpread: () => false }));

const fetchMock = vi.fn<typeof fetch>();
let validToken: string;
let recipe: Recipe;

const authorization = (init?: RequestInit) => new Headers(init?.headers).get('Authorization');
const updates = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');
const click = (name: string) => fireEvent.click(screen.getAllByRole('button', { name })[0]);

beforeAll(() => {
  // jsdom kent de modale dialoog niet volledig.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});

beforeEach(() => {
  validToken = OLD_TOKEN;
  setStoredToken(OLD_TOKEN);
  recipe = {
    id: 'abc',
    name: 'Risotto',
    description: '',
    serves: 2,
    createdBy: EMAIL,
    instructions: [
      { step: 1, action: 'CUT', description: 'Snij de ui', duration: 0, appliance: '', ingredients: [] },
    ],
  };
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (input, init) => {
    if (authorization(init) !== `Bearer ${validToken}`) return new Response(null, { status: 401 });
    return Response.json(String(input).endsWith('/made') ? { count: 0, lastMadeAt: null } : recipe);
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function renderApp(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
  return queryClient;
}

async function editUntilExpired() {
  const queryClient = renderApp('/recipes/abc/edit');
  fireEvent.change(await screen.findByDisplayValue('Risotto'), { target: { value: 'Paella' } });
  validToken = NEW_TOKEN;
  click('Recept opslaan');
  await screen.findByRole('dialog');
  return queryClient;
}

describe('verlopen sessie', () => {
  it('bewaart de invoer en kan na opnieuw inloggen alsnog opslaan', async () => {
    await editUntilExpired();
    expect(screen.getByLabelText('Naam')).toHaveValue('Paella');

    // Ook als iemand anders het recept intussen heeft gewijzigd.
    recipe = { ...recipe, name: 'Gewijzigd op de server' };
    const callsBeforeLogin = fetchMock.mock.calls.length;
    click('Google');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(callsBeforeLogin));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByLabelText('Naam')).toHaveValue('Paella');

    click('Recept opslaan');
    await waitFor(() => expect(updates()).toHaveLength(2));
    const [, init] = updates()[1];
    expect(authorization(init)).toBe(`Bearer ${NEW_TOKEN}`);
    expect(JSON.parse(String(init?.body))).toMatchObject({ name: 'Paella' });
  });

  it('meldt mislukt inloggen en houdt de invoer vast', async () => {
    await editUntilExpired();
    click('Google mislukt');
    expect(screen.getByText(/Inloggen is niet gelukt/)).toBeInTheDocument();
    expect(screen.getByLabelText('Naam')).toHaveValue('Paella');
  });

  it('gaat bij uitloggen naar de inlogpagina', async () => {
    const queryClient = await editUntilExpired();
    click('Uitloggen zonder op te slaan');
    expect(await screen.findByRole('heading', { name: 'Receptenbeheer' })).toBeInTheDocument();
    expect(getStoredToken()).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it('laadt de pagina alsnog als de sessie bij openen al verlopen was', async () => {
    validToken = NEW_TOKEN;
    renderApp('/recipes/abc/edit');
    await screen.findByRole('dialog');
    click('Google');
    expect(await screen.findByDisplayValue('Risotto')).toBeInTheDocument();
  });

  it('houdt de kookwizard op dezelfde stap', async () => {
    const queryClient = renderApp('/recipes/abc/description');
    fireEvent.click(await screen.findByRole('button', { name: 'Koken' }));
    click('Afronden →');
    validToken = NEW_TOKEN;
    await act(() => queryClient.invalidateQueries());
    expect(await screen.findByText('Je sessie is verlopen')).toBeInTheDocument();
    click('Google');
    await waitFor(() => expect(screen.queryByText('Je sessie is verlopen')).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Klaar!' })).toBeInTheDocument();
  });

  it('negeert een late 401 op een oud token', async () => {
    const listener = vi.fn();
    const unsubscribe = onSessionExpired(listener);
    fetchMock.mockImplementation(async () => {
      setStoredToken('nieuw');
      return new Response(null, { status: 401 });
    });
    await expect(apiClient.get('/recipe')).rejects.toMatchObject({ status: 401 });
    unsubscribe();
    expect(listener).not.toHaveBeenCalled();
    expect(getStoredToken()).toBe('nieuw');
  });
});
