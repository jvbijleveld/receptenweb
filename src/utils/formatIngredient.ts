import { NON_ADDITIVE_UNITS, UNIT_LABELS, type Ingredient } from '../types/recipe';

/** Bijvoorbeeld "Grote ui (1 stuk)" of "Zout (snufje)". */
export function formatIngredient({ ingredientName, amount, unit }: Ingredient): string {
  const label = UNIT_LABELS[unit].toLowerCase();
  return `${ingredientName} (${NON_ADDITIVE_UNITS.has(unit) ? label : `${amount} ${label}`})`;
}
