import { getRecipes } from '../api/recipes';
import { useSavedQuery } from './useSavedQuery';

export function useRecipes() {
  return useSavedQuery({
    queryKey: ['recipes'],
    queryFn: getRecipes,
  });
}
