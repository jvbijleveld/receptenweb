import { expect, it } from 'vitest';
import { recipeFormSchema } from './recipeFormSchema';

function errorsFor(name: number, description: number, appliance: number, ingredientName: number) {
  const result = recipeFormSchema.safeParse({
    name: 'a'.repeat(name),
    description: 'a'.repeat(5000),
    serves: 2,
    instructions: [
      {
        step: 1,
        action: 'COOK',
        description: 'a'.repeat(description),
        duration: 0,
        appliance: 'a'.repeat(appliance),
        ingredients: [{ ingredientName: 'a'.repeat(ingredientName), amount: 1, unit: 'PIECE' }],
      },
    ],
  });
  return Object.fromEntries(result.error?.issues.map((i) => [i.path.join('.'), i.message]) ?? []);
}

it('accepteert teksten tot en met de maximale lengte van de API', () => {
  expect(errorsFor(128, 512, 128, 128)).toEqual({});
});

it('meldt per veld dat de tekst te lang is', () => {
  expect(errorsFor(129, 513, 129, 129)).toEqual({
    name: 'Maximaal 128 tekens',
    'instructions.0.description': 'Maximaal 512 tekens',
    'instructions.0.appliance': 'Maximaal 128 tekens',
    'instructions.0.ingredients.0.ingredientName': 'Maximaal 128 tekens',
  });
});
