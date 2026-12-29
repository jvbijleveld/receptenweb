/**
 * Bewaart opgehaalde gegevens op het toestel, zodat ze zonder internet te lezen zijn. Elke sleutel bevat het
 * e-mailadres van de gebruiker, zodat iemand anders ze nooit te zien krijgt.
 */
const BASE = 'recepten_offline';

/** Verhoog dit als de vorm van de gegevens verandert; wat eerder bewaard is, wordt dan niet meer gelezen. */
const VERSION = 1;

type QueryKey = readonly unknown[];

function userPrefix(email: string): string {
  return `${BASE}:${VERSION}:${encodeURIComponent(email)}:`;
}

function storageKey(email: string, queryKey: QueryKey): string {
  return userPrefix(email) + JSON.stringify(queryKey);
}

export function readSavedData<T>(email: string, queryKey: QueryKey): T | undefined {
  const saved = localStorage.getItem(storageKey(email, queryKey));
  if (saved === null) return undefined;
  try {
    return JSON.parse(saved) as T;
  } catch {
    // Onleesbaar is hetzelfde als niet bewaard: de app haalt het dan opnieuw op.
    return undefined;
  }
}

export function saveData(email: string, queryKey: QueryKey, data: unknown): void {
  try {
    localStorage.setItem(storageKey(email, queryKey), JSON.stringify(data));
  } catch (error) {
    // De opslag is vol. Met internet werkt alles gewoon door.
    console.warn('Kon gegevens niet bewaren voor offline gebruik.', error);
  }
}

export function removeSavedData(email: string, queryKey: QueryKey): void {
  localStorage.removeItem(storageKey(email, queryKey));
}

/** Wist de bewaarde gegevens van iedereen, behalve die van de gebruiker die mag blijven. */
export function clearSavedData(keepEmail?: string | null): void {
  const keepPrefix = keepEmail ? userPrefix(keepEmail) : null;
  Object.keys(localStorage)
    .filter((key) => key.startsWith(`${BASE}:`))
    .filter((key) => keepPrefix === null || !key.startsWith(keepPrefix))
    .forEach((key) => localStorage.removeItem(key));
}
