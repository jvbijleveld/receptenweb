import { describe, expect, it } from 'vitest';
import { aggregateIngredients } from './shoppingList';
import type { Recipe } from '../types/recipe';

function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    name: 'Test recipe',
    description: '',
    serves: 4,
    instructions: [],
    ...overrides,
  };
}

describe('aggregateIngredients', () => {
  it('sums amounts for the same ingredient and unit across instructions', () => {
    const recipe = makeRecipe({
      instructions: [
        {
          step: 1,
          action: 'ADD_INGREDIENT',
          description: 'Add flour',
          duration: 0,
          appliance: '',
          ingredients: [{ ingredientName: 'Flour', amount: 100, unit: 'GRAMS' }],
        },
        {
          step: 2,
          action: 'ADD_INGREDIENT',
          description: 'Add more flour',
          duration: 0,
          appliance: '',
          ingredients: [{ ingredientName: 'flour', amount: 50, unit: 'GRAMS' }],
        },
      ],
    });

    const result = aggregateIngredients(recipe);

    expect(result).toEqual([{ ingredientName: 'Flour', unit: 'GRAMS', amount: 150 }]);
  });

  it('does not merge the same ingredient across different units', () => {
    const recipe = makeRecipe({
      instructions: [
        {
          step: 1,
          action: 'ADD_INGREDIENT',
          description: '',
          duration: 0,
          appliance: '',
          ingredients: [
            { ingredientName: 'Flour', amount: 100, unit: 'GRAMS' },
            { ingredientName: 'Flour', amount: 2, unit: 'TABLESPOON' },
          ],
        },
      ],
    });

    const result = aggregateIngredients(recipe);

    expect(result).toHaveLength(2);
    expect(result).toEqual(
      expect.arrayContaining([
        { ingredientName: 'Flour', unit: 'GRAMS', amount: 100 },
        { ingredientName: 'Flour', unit: 'TABLESPOON', amount: 2 },
      ]),
    );
  });

  it('de-dupes non-additive units without summing a quantity', () => {
    const recipe = makeRecipe({
      instructions: [
        {
          step: 1,
          action: 'ADD_INGREDIENT',
          description: '',
          duration: 0,
          appliance: '',
          ingredients: [{ ingredientName: 'Salt', amount: 1, unit: 'TO_TASTE' }],
        },
        {
          step: 2,
          action: 'ADD_INGREDIENT',
          description: '',
          duration: 0,
          appliance: '',
          ingredients: [{ ingredientName: 'salt', amount: 1, unit: 'TO_TASTE' }],
        },
      ],
    });

    const result = aggregateIngredients(recipe);

    expect(result).toEqual([{ ingredientName: 'Salt', unit: 'TO_TASTE', amount: null }]);
  });

  it('sorts results alphabetically by ingredient name', () => {
    const recipe = makeRecipe({
      instructions: [
        {
          step: 1,
          action: 'ADD_INGREDIENT',
          description: '',
          duration: 0,
          appliance: '',
          ingredients: [
            { ingredientName: 'Zucchini', amount: 1, unit: 'PIECE' },
            { ingredientName: 'Apple', amount: 1, unit: 'PIECE' },
          ],
        },
      ],
    });

    const result = aggregateIngredients(recipe);

    expect(result.map((item) => item.ingredientName)).toEqual(['Apple', 'Zucchini']);
  });

  it('telt ingrediënten zonder eenheid of hoeveelheid bij elkaar op', () => {
    const recipe = makeRecipe({
      instructions: [
        {
          step: 1,
          action: 'ADD_INGREDIENT',
          description: '',
          duration: 0,
          appliance: '',
          ingredients: [
            { ingredientName: 'Ei', amount: null, unit: null },
            { ingredientName: 'ei', amount: 2, unit: null },
            { ingredientName: 'Ei', amount: 1, unit: null },
            { ingredientName: 'Peper', amount: null, unit: null },
          ],
        },
      ],
    });

    expect(aggregateIngredients(recipe)).toEqual([
      { ingredientName: 'Ei', unit: null, amount: 3 },
      { ingredientName: 'Peper', unit: null, amount: null },
    ]);
  });
});
