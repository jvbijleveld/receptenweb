import { GoogleLogin, GoogleOAuthProvider, type CredentialResponse } from '@react-oauth/google';

interface GoogleLoginButtonProps {
  onSuccess: (response: CredentialResponse) => void;
  onError: () => void;
}

/**
 * De inlogknop van Google. De provider laadt het script van Google maar één keer. Daarom staat die hier en niet om
 * de hele app: na een start zonder internet wordt het script zo alsnog geladen zodra deze knop verschijnt.
 */
export function GoogleLoginButton({ onSuccess, onError }: GoogleLoginButtonProps) {
  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <GoogleLogin onSuccess={onSuccess} onError={onError} />
    </GoogleOAuthProvider>
  );
}
