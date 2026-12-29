import { getLastMade } from '../api/recipes';
import { useSavedQuery } from './useSavedQuery';

export function useLastMade() {
  return useSavedQuery({
    queryKey: ['last-made'],
    queryFn: getLastMade,
  });
}
