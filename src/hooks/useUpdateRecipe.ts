import { useQueryClient } from '@tanstack/react-query';
import { updateRecipe } from '../api/recipes';
import type { Recipe } from '../types/recipe';
import { useOnlineMutation } from './useOnlineMutation';

export function useUpdateRecipe(recipeId: string) {
  const queryClient = useQueryClient();

  return useOnlineMutation({
    mutationFn: (recipe: Recipe) => updateRecipe(recipeId, recipe),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId] });
    },
  });
}
