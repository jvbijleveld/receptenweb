import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateRecipe } from '../api/recipes';
import type { Recipe } from '../types/recipe';

export function useUpdateRecipe(recipeId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recipe: Recipe) => updateRecipe(recipeId, recipe),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId] });
    },
  });
}
