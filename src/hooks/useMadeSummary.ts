import { useQuery } from '@tanstack/react-query';
import { getMadeSummary } from '../api/recipes';

export function useMadeSummary(recipeId: string) {
  return useQuery({
    queryKey: ['recipe', recipeId, 'made'],
    queryFn: () => getMadeSummary(recipeId),
  });
}
