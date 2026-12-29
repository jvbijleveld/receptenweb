import { onlineManager, QueryClient } from '@tanstack/react-query';
import { ApiError } from './api/client';

const MAX_RETRIES = 3;

/** Na een geweigerd verzoek (4xx) geeft hetzelfde verzoek weer hetzelfde antwoord. */
function shouldRetry(failureCount: number, error: Error): boolean {
  const isRejected = error instanceof ApiError && error.status < 500;
  return !isRejected && failureCount < MAX_RETRIES;
}

export function createQueryClient(): QueryClient {
  // TanStack Query gaat er bij het starten vanuit dat er internet is en luistert alleen naar veranderingen.
  onlineManager.setOnline(navigator.onLine);
  return new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } });
}
