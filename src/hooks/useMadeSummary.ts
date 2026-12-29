import { getMadeSummary } from '../api/recipes';
import { useSavedQuery } from './useSavedQuery';

export function useMadeSummary(recipeId: string) {
  return useSavedQuery({
    queryKey: ['recipe', recipeId, 'made'],
    queryFn: () => getMadeSummary(recipeId),
  });
}
