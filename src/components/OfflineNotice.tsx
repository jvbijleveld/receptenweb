import { useIsOnline } from '../hooks/useIsOnline';

export function OfflineNotice() {
  const isOnline = useIsOnline();

  // Staat er altijd, zodat een schermlezer de melding voorleest zodra de verbinding wegvalt.
  return (
    <div role="status" className="offline-notice">
      {!isOnline && 'Je bent offline. Je ziet bewaarde recepten.'}
    </div>
  );
}
