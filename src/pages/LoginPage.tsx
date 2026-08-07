import { useEffect } from 'react';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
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
    <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <h1 className="mb-2 text-2xl font-semibold text-stone-900">Receptenbeheer</h1>
        <p className="mb-6 text-sm text-stone-500">Log in met Google om je recepten te bekijken en beheren.</p>
        <div className="flex justify-center">
          <GoogleLogin onSuccess={handleSuccess} onError={() => undefined} />
        </div>
      </div>
    </div>
  );
}
