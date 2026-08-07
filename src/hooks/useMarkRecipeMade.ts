import { useMutation } from '@tanstack/react-query';
import { markRecipeAsMade } from '../api/recipes';

export function useMarkRecipeMade(recipeId: number) {
  return useMutation({
    mutationFn: () => markRecipeAsMade(recipeId),
  });
}
