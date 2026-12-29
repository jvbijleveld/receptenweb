import { Navigate, Outlet } from 'react-router-dom';
import { OfflineNotice } from '../components/OfflineNotice';
import { useIsOnline } from '../hooks/useIsOnline';
import { useAuth } from './AuthContext';
import { SessionExpiredDialog } from './SessionExpiredDialog';

export function ProtectedRoute() {
  const { token, isSessionExpired } = useAuth();
  const isOnline = useIsOnline();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // De pagina blijft onder de dialoog staan, zodat ingevulde gegevens bewaard blijven.
  // Offline kan niemand inloggen; de vraag wacht dan en de bewaarde recepten blijven leesbaar.
  return (
    <>
      <OfflineNotice />
      <Outlet />
      {isSessionExpired && isOnline && <SessionExpiredDialog />}
    </>
  );
}
