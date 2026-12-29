import { useEffect } from 'react';
import type { CredentialResponse } from '@react-oauth/google';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Notebook } from '../components/Notebook';
import { useAuth } from '../auth/AuthContext';
import { GoogleLoginButton } from '../auth/GoogleLoginButton';
import { useIsOnline } from '../hooks/useIsOnline';

export function LoginPage() {
  const { token, login } = useAuth();
  const isOnline = useIsOnline();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  useEffect(() => {
    document.title = 'Inloggen — Receptenbeheer';
  }, []);

  if (token) {
    return <Navigate to={from} replace />;
  }

  function handleSuccess(credentialResponse: CredentialResponse) {
    if (!credentialResponse.credential) {
      return;
    }
    login(credentialResponse.credential);
    navigate(from, { replace: true });
  }

  return (
    <Notebook>
      <h1 className="title my-(--line)">Receptenbeheer</h1>
      <p className="marker-note mb-(--line) -rotate-2">
        Log in met Google om je recepten te bekijken en beheren.
      </p>
      {isOnline ? (
        <GoogleLoginButton onSuccess={handleSuccess} onError={() => undefined} />
      ) : (
        <p role="status">Je bent offline. Inloggen heeft internet nodig.</p>
      )}
    </Notebook>
  );
}
