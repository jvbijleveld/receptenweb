import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { createRecipe, getRecipe, updateRecipe } from '../api/recipes';
import { AuthProvider } from '../auth/AuthContext';
import { setStoredToken } from '../auth/tokenStorage';
import { idToken } from '../test/idToken';
import type { Instruction, Recipe } from '../types/recipe';
import { RecipeFormPage } from './RecipeFormPage';

vi.mock('../api/recipes', () => ({
  createRecipe: vi.fn(),
  deleteRecipe: vi.fn(),
  getRecipe: vi.fn(),
  updateRecipe: vi.fn(),
}));

function instruction(step: number, description: string): Instruction {
  return { id: `id-${step}`, step, action: 'COOK', description, duration: 0, appliance: '', ingredients: [] };
}

const recipe: Recipe = {
  id: 'abc',
  name: 'Risotto',
  description: '',
  serves: 2,
  createdBy: 'kok@example.com',
  // Bewust niet op volgorde.
  instructions: [instruction(3, 'Serveer'), instruction(1, 'Snij de ui'), instruction(2, 'Bak de ui')],
};

function renderForm(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/recipes/new" element={<RecipeFormPage />} />
            <Route path="/recipes/:recipeId/edit" element={<RecipeFormPage />} />
            <Route path="/recipes/:recipeId/description" element={<p>Receptpagina</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

// Knoppen en meldingen staan er twee keer: voor smalle en voor brede schermen.
const save = () => fireEvent.click(screen.getAllByRole('button', { name: 'Recept opslaan' })[0]);
const stepButton = (name: RegExp) => screen.getByRole('button', { name });
const removeStep = (index: number) =>
  fireEvent.click(screen.getAllByRole('button', { name: 'Instructie verwijderen' })[index]);
const moveStep = (index: number, direction: 'omhoog' | 'omlaag') =>
  fireEvent.click(
    screen.getAllByRole('button', { name: `Instructie ${direction} verplaatsen` })[index],
  );

describe('RecipeFormPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    setStoredToken(idToken('kok@example.com'));
    vi.mocked(getRecipe).mockResolvedValue(recipe);
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('laat een ander dan de eigenaar niet bewerken', async () => {
    setStoredToken(idToken('gast@example.com'));
    renderForm('/recipes/abc/edit');

    expect(await screen.findByText('Alleen de eigenaar kan dit recept bewerken.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Naam')).not.toBeInTheDocument();
  });

  it('klapt de eerste stap met een fout open en toont daar de melding', async () => {
    vi.mocked(getRecipe).mockResolvedValue({
      ...recipe,
      instructions: [
        instruction(1, 'Snij de ui'),
        { ...instruction(2, 'Bak de ui'), appliance: 'a'.repeat(129) },
      ],
    });
    renderForm('/recipes/abc/edit');
    await screen.findByDisplayValue('Risotto');
    save();

    expect(await screen.findByText('Maximaal 128 tekens')).toBeInTheDocument();
    expect(stepButton(/Bak de ui/)).toHaveAttribute('aria-expanded', 'true');
    expect(updateRecipe).not.toHaveBeenCalled();
  });

  it('toont een foutmelding in plaats van een leeg formulier als laden mislukt', async () => {
    vi.mocked(getRecipe).mockRejectedValue(new Error('stuk'));
    renderForm('/recipes/abc/edit');

    expect(await screen.findByText('Kon dit recept niet laden.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Naam')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Recept opslaan' })).not.toBeInTheDocument();
  });

  it('toont en bewaart de stappen op volgorde van stapnummer', async () => {
    vi.mocked(updateRecipe).mockResolvedValue(recipe);
    renderForm('/recipes/abc/edit');
    await screen.findByDisplayValue('Risotto');
    save();

    expect(await screen.findByText('Receptpagina')).toBeInTheDocument();
    const [id, payload] = vi.mocked(updateRecipe).mock.calls[0];
    expect(id).toBe('abc');
    expect(payload.instructions).toEqual([
      instruction(1, 'Snij de ui'),
      instruction(2, 'Bak de ui'),
      instruction(3, 'Serveer'),
    ]);
  });

  it('houdt de invoer vast en toont een melding als bijwerken mislukt', async () => {
    vi.mocked(updateRecipe).mockRejectedValueOnce(new Error('stuk')).mockResolvedValueOnce(recipe);
    renderForm('/recipes/abc/edit');
    fireEvent.change(await screen.findByDisplayValue('Risotto'), { target: { value: 'Paella' } });
    save();

    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent('Kon het recept niet opslaan');
    expect(screen.getByLabelText('Naam')).toHaveValue('Paella');

    save();
    expect(await screen.findByText('Receptpagina')).toBeInTheDocument();
  });

  it('kan een recept met lege velden uit de API opslaan', async () => {
    const empty = null as never;
    vi.mocked(updateRecipe).mockResolvedValue(recipe);
    vi.mocked(getRecipe).mockResolvedValue({
      ...recipe,
      description: empty,
      instructions: [
        {
          ...instruction(1, 'Snij de ui'),
          action: empty,
          duration: empty,
          appliance: empty,
          ingredients: [{ id: 'ui', ingredientName: 'Ui', amount: empty, unit: empty }],
        },
      ],
    });
    renderForm('/recipes/abc/edit');
    await screen.findByDisplayValue('Risotto');
    save();

    expect(await screen.findByText('Receptpagina')).toBeInTheDocument();
    expect(vi.mocked(updateRecipe).mock.calls[0][1]).toMatchObject({
      description: '',
      instructions: [
        {
          action: 'ADD_INGREDIENT',
          duration: 0,
          appliance: '',
          ingredients: [{ id: 'ui', ingredientName: 'Ui', amount: 0, unit: 'PIECE' }],
        },
      ],
    });
  });

  it('meldt een dubbele naam bij het naamveld en slaat op na een andere naam', async () => {
    vi.mocked(updateRecipe)
      .mockRejectedValueOnce(new ApiError('conflict', 409))
      .mockResolvedValueOnce(recipe);
    renderForm('/recipes/abc/edit');
    const name = await screen.findByLabelText('Naam');
    save();

    expect(await screen.findByText('Er bestaat al een recept met deze naam')).toBeInTheDocument();
    expect(screen.queryByText(/Kon het recept niet opslaan/)).not.toBeInTheDocument();
    expect(name).toHaveFocus();

    fireEvent.change(name, { target: { value: 'Risotto met ui' } });
    save();
    expect(await screen.findByText('Receptpagina')).toBeInTheDocument();
  });

  it('toont een melding als aanmaken mislukt en gaat na een geslaagde poging naar het recept', async () => {
    vi.mocked(createRecipe).mockRejectedValueOnce(new Error('stuk')).mockResolvedValueOnce(recipe);
    renderForm('/recipes/new');
    fireEvent.change(screen.getByLabelText('Naam'), { target: { value: 'Soep' } });
    fireEvent.change(screen.getAllByLabelText('Beschrijving')[0], { target: { value: 'Lekker' } });
    fireEvent.change(screen.getAllByLabelText('Beschrijving')[1], { target: { value: 'Kook water' } });
    save();
    expect((await screen.findAllByRole('alert'))[0]).toHaveTextContent('Kon het recept niet opslaan');

    save();
    expect(await screen.findByText('Receptpagina')).toBeInTheDocument();
    expect(createRecipe).toHaveBeenCalledTimes(2);
  });

  it.each([
    { removed: 0, label: 'erboven' },
    { removed: 2, label: 'eronder' },
  ])('houdt dezelfde stap open als een stap $label wordt verwijderd', async ({ removed }) => {
    renderForm('/recipes/abc/edit');
    await screen.findByDisplayValue('Risotto');
    fireEvent.click(stepButton(/Bak de ui/));
    removeStep(removed);

    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Instructie verwijderen' })).toHaveLength(2),
    );
    expect(stepButton(/Bak de ui/)).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('button', { expanded: true })).toHaveLength(1);
  });

  it('bewaart verplaatste stappen in de nieuwe volgorde, met hun invoer en ingrediënten', async () => {
    const ui = { id: 'ui', ingredientName: 'Ui', amount: 2, unit: 'PIECE' as const };
    const boter = { id: 'boter', ingredientName: 'Boter', amount: 30, unit: 'GRAMS' as const };
    vi.mocked(updateRecipe).mockResolvedValue(recipe);
    vi.mocked(getRecipe).mockResolvedValue({
      ...recipe,
      instructions: [
        { ...instruction(1, 'Snij de ui'), ingredients: [ui] },
        { ...instruction(2, 'Bak de ui'), ingredients: [boter] },
        instruction(3, 'Serveer'),
      ],
    });
    renderForm('/recipes/abc/edit');
    fireEvent.change(await screen.findByDisplayValue('Snij de ui'), {
      target: { value: 'Snipper de ui' },
    });
    moveStep(0, 'omlaag');

    // De verplaatste stap blijft open, met zijn eigen ingrediënten.
    await waitFor(() => expect(stepButton(/^2\s*Snipper de ui/)).toHaveAttribute('aria-expanded', 'true'));
    expect(screen.getAllByRole('button', { expanded: true })).toHaveLength(1);
    expect(screen.getByLabelText('Ingrediënt')).toHaveValue('Ui');
    fireEvent.change(screen.getByLabelText('Hoeveelheid'), { target: { value: '3' } });

    moveStep(2, 'omhoog');
    await waitFor(() => expect(stepButton(/^3\s*Snipper de ui/)).toHaveAttribute('aria-expanded', 'true'));
    save();

    expect(await screen.findByText('Receptpagina')).toBeInTheDocument();
    expect(vi.mocked(updateRecipe).mock.calls[0][1].instructions).toEqual([
      { ...instruction(2, 'Bak de ui'), step: 1, ingredients: [boter] },
      { ...instruction(3, 'Serveer'), step: 2 },
      { ...instruction(1, 'Snipper de ui'), step: 3, ingredients: [{ ...ui, amount: 3 }] },
    ]);
  });

  it('verplaatst de eerste stap niet omhoog en de laatste niet omlaag', async () => {
    renderForm('/recipes/abc/edit');
    await screen.findByDisplayValue('Risotto');
    moveStep(0, 'omhoog');
    moveStep(2, 'omlaag');

    expect(stepButton(/^1\s*Snij de ui/)).toBeInTheDocument();
    expect(stepButton(/^2\s*Bak de ui/)).toBeInTheDocument();
    expect(stepButton(/^3\s*Serveer/)).toBeInTheDocument();
  });

  it('klapt alles dicht als de geopende stap wordt verwijderd', async () => {
    renderForm('/recipes/abc/edit');
    await screen.findByDisplayValue('Risotto');
    removeStep(0);

    await waitFor(() => expect(screen.queryByText('Snij de ui')).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { expanded: true })).not.toBeInTheDocument();
  });
});
