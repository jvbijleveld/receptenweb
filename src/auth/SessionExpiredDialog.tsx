import { useEffect, useRef, useState } from 'react';
import type { CredentialResponse } from '@react-oauth/google';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { GoogleLoginButton } from './GoogleLoginButton';

/** Laat opnieuw inloggen zonder de pagina eronder te verlaten. */
export function SessionExpiredDialog() {
  const { login, logout } = useAuth();
  const queryClient = useQueryClient();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [hasFailed, setHasFailed] = useState(false);

  function open() {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }

  useEffect(open, []);

  function handleSuccess({ credential }: CredentialResponse) {
    if (!credential) {
      setHasFailed(true);
      return;
    }
    login(credential);
    // Haal op wat door de verlopen sessie niet geladen kon worden.
    queryClient.invalidateQueries();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="session-expired-heading"
      className="m-auto max-w-md bg-paper p-(--line) text-ink backdrop:bg-black/60"
      // Zonder inloggen werkt de pagina niet, dus Escape sluit de dialoog niet.
      onCancel={(event) => event.preventDefault()}
      onClose={open}
    >
      <h2 id="session-expired-heading" className="title">
        Je sessie is verlopen
      </h2>
      <p className="my-(--line)">Log opnieuw in om verder te gaan. Wat je hebt ingevuld, blijft staan.</p>
      <GoogleLoginButton onSuccess={handleSuccess} onError={() => setHasFailed(true)} />
      {hasFailed && (
        <p className="error" role="alert">
          Inloggen is niet gelukt. Probeer het opnieuw.
        </p>
      )}
      <button type="button" onClick={logout} className="link mt-(--line)">
        Uitloggen zonder op te slaan
      </button>
    </dialog>
  );
}
