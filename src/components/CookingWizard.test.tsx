import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { markRecipeAsMade } from '../api/recipes';
import type { Recipe } from '../types/recipe';
import { CookingWizard } from './CookingWizard';

vi.mock('../api/recipes', () => ({ markRecipeAsMade: vi.fn() }));

const recipe: Recipe = {
  id: 'abc',
  name: 'Risotto',
  description: '',
  serves: 2,
  // Bewust niet op volgorde.
  instructions: [
    {
      step: 2,
      action: 'BAKE',
      description: 'Bak de ui',
      duration: 5,
      appliance: 'koekenpan',
      ingredients: [{ ingredientName: 'Olie', amount: 0, unit: 'TO_TASTE' }],
    },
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

const click = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('CookingWizard', () => {
  const onClose = vi.fn();

  beforeAll(() => {
    // jsdom kent de modale dialoog niet volledig.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
  });

  beforeEach(() => {
    vi.clearAllMocks();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CookingWizard recipe={recipe} recipeId="abc" onClose={onClose} />
      </QueryClientProvider>,
    );
  });

  afterEach(() => {
    cleanup();
    onlineManager.setOnline(true);
  });

  it('begint bij de eerste stap en toont alleen de ingrediënten van de volgende stap', () => {
    expect(screen.getByRole('heading', { name: 'Stap 1 van 2' })).toBeInTheDocument();
    expect(screen.getByText('Snij de ui')).toBeInTheDocument();
    expect(screen.getByText(/Ui \(1 stuk\)/)).toBeInTheDocument();
    expect(screen.queryByText(/koekenpan/)).not.toBeInTheDocument();
    expect(screen.getByText(/Olie \(naar smaak\)/)).toBeInTheDocument();
    expect(screen.queryByText('Bak de ui')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Vorige/ })).toBeDisabled();
  });

  it('bladert met knoppen en pijltjestoetsen', () => {
    click(/Volgende/);
    expect(screen.getByText('Bak de ui')).toBeInTheDocument();
    expect(screen.getByText(/koekenpan/)).toBeInTheDocument();
    expect(screen.getByText('Dit is de laatste stap')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' });
    expect(screen.getByText('Snij de ui')).toBeInTheDocument();
  });

  it('markeert pas als gekookt na bevestiging aan het einde', async () => {
    vi.mocked(markRecipeAsMade).mockRejectedValueOnce(new Error('stuk')).mockResolvedValueOnce();
    click(/Volgende/);
    click(/Afronden/);
    expect(markRecipeAsMade).not.toHaveBeenCalled();

    click(/Ja, gekookt/);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    click(/Ja, gekookt/);
    expect(await screen.findByText(/Eet smakelijk/)).toBeInTheDocument();
    expect(markRecipeAsMade).toHaveBeenCalledTimes(2);
    expect(markRecipeAsMade).toHaveBeenCalledWith('abc');
  });

  it('meldt offline meteen dat markeren internet nodig heeft', async () => {
    onlineManager.setOnline(false);
    click(/Volgende/);
    click(/Afronden/);
    click(/Ja, gekookt/);

    expect(await screen.findByRole('alert')).toHaveTextContent('Hiervoor heb je internet nodig.');
    expect(screen.getByRole('button', { name: /Ja, gekookt/ })).toBeEnabled();
    expect(markRecipeAsMade).not.toHaveBeenCalled();
  });

  it('sluit zonder te markeren', () => {
    click(/Volgende/);
    click(/Afronden/);
    click(/Nee, sluiten/);
    expect(onClose).toHaveBeenCalled();
    expect(markRecipeAsMade).not.toHaveBeenCalled();
  });
});
