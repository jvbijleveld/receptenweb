import { useMutation, useQueryClient } from '@tanstack/react-query';
import { markRecipeAsMade } from '../api/recipes';

export function useMarkRecipeMade(recipeId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => markRecipeAsMade(recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId, 'made'] });
      queryClient.invalidateQueries({ queryKey: ['last-made'] });
    },
  });
}
