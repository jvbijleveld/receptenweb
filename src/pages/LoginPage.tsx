import { useEffect } from 'react';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Notebook } from '../components/Notebook';
import { useAuth } from '../auth/AuthContext';

export function LoginPage() {
  const { token, login } = useAuth();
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
      <GoogleLogin onSuccess={handleSuccess} onError={() => undefined} />
    </Notebook>
  );
}
