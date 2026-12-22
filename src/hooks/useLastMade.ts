import { useQuery } from '@tanstack/react-query';
import { getLastMade } from '../api/recipes';

export function useLastMade() {
  return useQuery({
    queryKey: ['last-made'],
    queryFn: getLastMade,
  });
}
