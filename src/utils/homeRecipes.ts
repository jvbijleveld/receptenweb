import type { LastMade, Recipe } from '../types/recipe';

export const HOME_LIST_SIZE = 4;
const FORGOTTEN_AFTER_DAYS = 30;

function toTime(date: string | null | undefined): number {
  return date ? new Date(date).getTime() : 0;
}

export function newestRecipes(recipes: Recipe[]): Recipe[] {
  return [...recipes]
    .sort((a, b) => toTime(b.createdAt) - toTime(a.createdAt))
    .slice(0, HOME_LIST_SIZE);
}

// Eén willekeurig getal per recept, zolang de app open is. Zo verspringt de keuze niet als je
// terugkomt van een recept of als de gegevens op de achtergrond worden ververst.
const shuffleKeys = new Map<string, number>();

function shuffleKey(id: string): number {
  const key = shuffleKeys.get(id) ?? Math.random();
  shuffleKeys.set(id, key);
  return key;
}

/** Willekeurige recepten die minstens 30 dagen niet, of nog nooit, gekookt zijn. */
export function forgottenRecipes(
  recipes: Recipe[],
  lastMade: LastMade[],
  excluded: Recipe[],
  now = new Date(),
): Recipe[] {
  const limit = new Date(now);
  limit.setDate(limit.getDate() - FORGOTTEN_AFTER_DAYS);
  const recentlyMade = new Set(
    lastMade.filter((made) => toTime(made.lastMadeAt) > limit.getTime()).map((made) => made.recipeId),
  );
  const excludedIds = new Set(excluded.map((recipe) => recipe.id));

  return recipes
    .filter(({ id }) => id && !recentlyMade.has(id) && !excludedIds.has(id))
    .sort((a, b) => shuffleKey(a.id!) - shuffleKey(b.id!))
    .slice(0, HOME_LIST_SIZE);
}
