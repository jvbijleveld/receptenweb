import { skipToken, useQuery } from '@tanstack/react-query';
import { getRecipe } from '../api/recipes';

export function useRecipe(recipeId: string | undefined) {
  return useQuery({
    queryKey: ['recipe', recipeId],
    queryFn: recipeId ? () => getRecipe(recipeId) : skipToken,
  });
}
