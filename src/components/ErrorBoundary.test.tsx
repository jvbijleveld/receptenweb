import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getMadeSummary, getRecipe } from '../api/recipes';
import { AuthProvider } from '../auth/AuthContext';
import { setStoredToken } from '../auth/tokenStorage';
import { AppRoutes } from '../router';
import { idToken } from '../test/idToken';
import type { Unit } from '../types/recipe';
import { ErrorBoundary } from './ErrorBoundary';

vi.mock('../api/recipes', () => ({ getMadeSummary: vi.fn(), getRecipe: vi.fn() }));
// jsdom kent matchMedia niet.
vi.mock('../hooks/useIsSpread', () => ({ useIsSpread: () => false }));

function Broken(): never {
  throw new Error('stuk');
}

function App() {
  return (
    <ErrorBoundary resetKey={useLocation().pathname}>
      <Routes>
        <Route path="/" element={<p>Receptenlijst</p>} />
        <Route path="/stuk" element={<Broken />} />
      </Routes>
    </ErrorBoundary>
  );
}

beforeEach(() => {
  // React meldt opgevangen fouten ook in de console.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

it('toont een melding bij een fout en herstelt na navigeren', () => {
  render(
    <MemoryRouter initialEntries={['/stuk']}>
      <App />
    </MemoryRouter>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('kan niet worden getoond');

  fireEvent.click(screen.getByRole('link', { name: 'Naar recepten' }));
  expect(screen.getByText('Receptenlijst')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('vangt in de app een onbekende eenheid uit de API op', async () => {
  setStoredToken(idToken('kok@example.com'));
  vi.mocked(getMadeSummary).mockResolvedValue({ count: 0, lastMadeAt: null });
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
        ingredients: [{ ingredientName: 'Rijst', amount: 1, unit: 'KILO' as Unit }],
      },
    ],
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/recipes/abc/shopping-list']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );

  expect(await screen.findByText('Er ging iets mis')).toBeInTheDocument();
});
