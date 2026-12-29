import { onlineManager, useMutation } from '@tanstack/react-query';
import { OfflineError } from '../offline/OfflineError';

interface OnlineMutationOptions<TData, TVariables> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  onSuccess: () => void;
}

/**
 * Een opdracht die offline meteen mislukt. TanStack Query zet opdrachten zonder internet anders in de wacht en
 * voert ze later alsnog uit.
 */
export function useOnlineMutation<TData, TVariables = void>({
  mutationFn,
  onSuccess,
}: OnlineMutationOptions<TData, TVariables>) {
  return useMutation({
    networkMode: 'always',
    mutationFn: async (variables: TVariables) => {
      if (!onlineManager.isOnline()) throw new OfflineError();
      return mutationFn(variables);
    },
    onSuccess,
  });
}
