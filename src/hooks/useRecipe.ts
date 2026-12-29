import { skipToken, useQueryClient } from '@tanstack/react-query';
import { isNotFound } from '../api/client';
import { getRecipe } from '../api/recipes';
import { forgetRecipe } from '../offline/forgetRecipe';
import type { Recipe } from '../types/recipe';
import { useSavedQuery } from './useSavedQuery';

export function useRecipe(recipeId: string | undefined) {
  const queryClient = useQueryClient();

  async function loadRecipe(id: string): Promise<Recipe> {
    try {
      return await getRecipe(id);
    } catch (error) {
      if (isNotFound(error)) {
        forgetRecipe(queryClient, id);
      }
      throw error;
    }
  }

  return useSavedQuery<Recipe>({
    queryKey: ['recipe', recipeId],
    queryFn: recipeId ? () => loadRecipe(recipeId) : skipToken,
    // Een recept dat de pagina niet kan tonen, zou die anders ook na herstel van de API laten vastlopen.
    canSave: (recipe) => Array.isArray(recipe.instructions),
  });
}
