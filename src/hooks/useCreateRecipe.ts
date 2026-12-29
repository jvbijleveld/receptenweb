import { useQueryClient } from '@tanstack/react-query';
import { createRecipe } from '../api/recipes';
import type { Recipe } from '../types/recipe';
import { useOnlineMutation } from './useOnlineMutation';

export function useCreateRecipe() {
  const queryClient = useQueryClient();

  return useOnlineMutation({
    mutationFn: (recipe: Recipe) => createRecipe(recipe),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });
}
