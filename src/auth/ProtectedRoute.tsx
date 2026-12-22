import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { SessionExpiredDialog } from './SessionExpiredDialog';

export function ProtectedRoute() {
  const { token, isSessionExpired } = useAuth();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // De pagina blijft onder de dialoog staan, zodat ingevulde gegevens bewaard blijven.
  return (
    <>
      <Outlet />
      {isSessionExpired && <SessionExpiredDialog />}
    </>
  );
}
