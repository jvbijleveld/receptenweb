import { NON_ADDITIVE_UNITS, type Recipe, type Unit } from '../types/recipe';

export interface ShoppingListItem {
  ingredientName: string;
  unit: Unit | null;
  amount: number | null;
}

export function aggregateIngredients(recipe: Recipe): ShoppingListItem[] {
  const groups = new Map<string, ShoppingListItem>();

  for (const instruction of recipe.instructions) {
    for (const ingredient of instruction.ingredients) {
      const normalizedName = ingredient.ingredientName.trim().toLowerCase();
      const key = `${normalizedName}::${ingredient.unit}`;
      const isAdditive = !ingredient.unit || !NON_ADDITIVE_UNITS.has(ingredient.unit);

      const existing = groups.get(key);
      if (existing) {
        if (isAdditive && ingredient.amount !== null) {
          existing.amount = (existing.amount ?? 0) + ingredient.amount;
        }
        continue;
      }

      groups.set(key, {
        ingredientName: ingredient.ingredientName.trim(),
        unit: ingredient.unit,
        amount: isAdditive ? ingredient.amount : null,
      });
    }
  }

  return Array.from(groups.values()).sort((a, b) =>
    a.ingredientName.localeCompare(b.ingredientName),
  );
}
