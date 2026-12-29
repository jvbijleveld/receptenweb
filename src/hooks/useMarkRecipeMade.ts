import { useQueryClient } from '@tanstack/react-query';
import { markRecipeAsMade } from '../api/recipes';
import { useOnlineMutation } from './useOnlineMutation';

export function useMarkRecipeMade(recipeId: string) {
  const queryClient = useQueryClient();

  return useOnlineMutation({
    mutationFn: () => markRecipeAsMade(recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId, 'made'] });
      queryClient.invalidateQueries({ queryKey: ['last-made'] });
    },
  });
}
