import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getMadeSummary, getRecipe, markRecipeAsMade } from '../api/recipes';
import { AuthProvider } from '../auth/AuthContext';
import { setStoredToken } from '../auth/tokenStorage';
import { idToken } from '../test/idToken';
import { RecipeDetailLayout } from './RecipeDetailLayout';

vi.mock('../api/recipes', () => ({
  getMadeSummary: vi.fn(),
  getRecipe: vi.fn(),
  markRecipeAsMade: vi.fn(),
}));
// jsdom kent matchMedia niet.
vi.mock('../hooks/useIsSpread', () => ({ useIsSpread: () => false }));

beforeEach(() => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  vi.mocked(getRecipe).mockResolvedValue({
    id: 'abc',
    name: 'Risotto',
    description: '',
    serves: 2,
    createdBy: 'kok@example.com',
    instructions: [],
  });
  vi.mocked(getMadeSummary).mockResolvedValue({ count: 0, lastMadeAt: null });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

async function renderAs(email: string) {
  setStoredToken(idToken(email));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/recipes/abc']}>
          <Routes>
            <Route path="/recipes/:recipeId" element={<RecipeDetailLayout />} />
          </Routes>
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
