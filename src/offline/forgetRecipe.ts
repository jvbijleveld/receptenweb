import type { QueryClient } from '@tanstack/react-query';
import { getStoredEmail } from '../auth/profile';
import type { Recipe } from '../types/recipe';
import { readSavedData, removeSavedData, saveData } from './savedData';

/** Haalt een recept dat niet meer bestaat uit de lijst en uit de bewaarde gegevens. */
export function forgetRecipe(queryClient: QueryClient, recipeId: string): void {
  const withoutRecipe = (recipes?: Recipe[]) => recipes?.filter((recipe) => recipe.id !== recipeId);
  queryClient.setQueryData<Recipe[]>(['recipes'], withoutRecipe);

  const email = getStoredEmail();
  if (!email) return;
  removeSavedData(email, ['recipe', recipeId]);
  removeSavedData(email, ['recipe', recipeId, 'made']);
  const savedRecipes = withoutRecipe(readSavedData<Recipe[]>(email, ['recipes']));
  if (savedRecipes) {
    saveData(email, ['recipes'], savedRecipes);
  }
}
