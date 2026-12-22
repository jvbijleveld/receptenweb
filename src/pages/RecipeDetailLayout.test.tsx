import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getMadeSummary, getRecipe, markRecipeAsMade } from '../api/recipes';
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
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('toont een melding als markeren als gekookt mislukt', async () => {
  vi.mocked(getRecipe).mockResolvedValue({
    id: 'abc',
    name: 'Risotto',
    description: '',
    serves: 2,
    instructions: [],
  });
  vi.mocked(getMadeSummary).mockResolvedValue({ count: 0, lastMadeAt: null });
  vi.mocked(markRecipeAsMade).mockRejectedValue(new Error('stuk'));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/recipes/abc']}>
        <Routes>
          <Route path="/recipes/:recipeId" element={<RecipeDetailLayout />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.click(await screen.findByRole('button', { name: 'Gekookt!' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('niet als gekookt markeren');
});
