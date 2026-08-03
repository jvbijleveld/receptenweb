import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createRecipe } from '../api/recipes';
import type { Recipe } from '../types/recipe';

export function useCreateRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recipe: Recipe) => createRecipe(recipe),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });
}
