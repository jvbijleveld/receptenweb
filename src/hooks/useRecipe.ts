import { useQuery } from '@tanstack/react-query';
import { getRecipe } from '../api/recipes';

export function useRecipe(recipeId: number) {
  return useQuery({
    queryKey: ['recipe', recipeId],
    queryFn: () => getRecipe(recipeId),
    enabled: Number.isFinite(recipeId),
  });
}
