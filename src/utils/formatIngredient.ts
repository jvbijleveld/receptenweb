import { NON_ADDITIVE_UNITS, UNIT_LABELS, type Ingredient, type Unit } from '../types/recipe';

/** Bijvoorbeeld "2 stuk", "snufje", of alleen "2" als de eenheid ontbreekt. Leeg als er niets bekend is. */
export function formatAmount(amount: number | null, unit: Unit | null): string {
  // Een eenheid die de app nog niet kent, tonen we zoals de API hem geeft.
  const label = unit && (UNIT_LABELS[unit] ?? unit).toLowerCase();
  const shownAmount = unit && NON_ADDITIVE_UNITS.has(unit) ? null : amount;
  return [shownAmount, label].filter((part) => part !== null).join(' ');
}

/** Bijvoorbeeld "Grote ui (1 stuk)", "Zout (snufje)" of "Peper". */
export function formatIngredient({ ingredientName, amount, unit }: Ingredient): string {
  const formattedAmount = formatAmount(amount, unit);
  return formattedAmount ? `${ingredientName} (${formattedAmount})` : ingredientName;
}
