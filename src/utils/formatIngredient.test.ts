import { expect, it } from 'vitest';
import type { Unit } from '../types/recipe';
import { formatIngredient } from './formatIngredient';

it.each([
  { amount: 1, unit: 'PIECE' as const, expected: 'Ui (1 stuk)' },
  { amount: 0, unit: 'GRAMS' as const, expected: 'Ui (0 gram)' },
  { amount: 3, unit: 'TO_TASTE' as const, expected: 'Ui (naar smaak)' },
  { amount: 2, unit: null, expected: 'Ui (2)' },
  { amount: null, unit: 'GRAMS' as const, expected: 'Ui (gram)' },
  { amount: null, unit: null, expected: 'Ui' },
  { amount: 1, unit: 'KILO' as Unit, expected: 'Ui (1 kilo)' },
])('toont $amount $unit als "$expected"', ({ amount, unit, expected }) => {
  expect(formatIngredient({ ingredientName: 'Ui', amount, unit })).toBe(expected);
});
