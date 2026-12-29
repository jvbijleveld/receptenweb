import { skipToken, useQuery, type SkipToken } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { getStoredEmail } from '../auth/profile';
import { readSavedData, saveData } from '../offline/savedData';

interface SavedQueryOptions<T> {
  queryKey: readonly unknown[];
  queryFn: (() => Promise<T>) | SkipToken;
  /** Of deze gegevens bewaard mogen worden; standaard altijd. */
  canSave?: (data: T) => boolean;
}

/** Haalt gegevens op en bewaart ze op het toestel. Tot het antwoord er is, en offline, staat de bewaarde versie er. */
export function useSavedQuery<T>({ queryKey, queryFn, canSave = () => true }: SavedQueryOptions<T>) {
  const { profile } = useAuth();
  const email = profile?.email;

  async function fetchAndSave(fetchData: () => Promise<T>): Promise<T> {
    const emailAtStart = getStoredEmail();
    const data = await fetchData();
    // Is er intussen uitgelogd of iemand anders ingelogd, dan mag dit antwoord niet meer bewaard worden.
    if (emailAtStart && emailAtStart === getStoredEmail() && canSave(data)) {
      saveData(emailAtStart, queryKey, data);
    }
    return data;
  }

  return useQuery({
    queryKey,
    queryFn: queryFn === skipToken ? skipToken : () => fetchAndSave(queryFn),
    initialData: () => (email ? readSavedData<T>(email, queryKey) : undefined),
    // Altijd verouderd, zodat de actuele versie wordt opgehaald zodra dat kan.
    initialDataUpdatedAt: 0,
  });
}
