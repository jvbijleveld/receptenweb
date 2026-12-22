import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { jwtDecode } from 'jwt-decode';
import { onSessionExpired } from '../api/client';
import { clearStoredToken, getStoredToken, setStoredToken } from './tokenStorage';

interface GoogleIdTokenPayload {
  name?: string;
  email?: string;
  picture?: string;
}

export interface AuthProfile {
  name: string | null;
  email: string | null;
  picture: string | null;
}

interface AuthContextValue {
  token: string | null;
  profile: AuthProfile | null;
  /** De API accepteert het token niet meer; de pagina blijft staan tot er opnieuw is ingelogd. */
  isSessionExpired: boolean;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function decodeProfile(token: string): AuthProfile | null {
  try {
    const payload = jwtDecode<GoogleIdTokenPayload>(token);
    return {
      name: payload.name ?? null,
      email: payload.email ?? null,
      picture: payload.picture ?? null,
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [profile, setProfile] = useState<AuthProfile | null>(() => {
    const existing = getStoredToken();
    return existing ? decodeProfile(existing) : null;
  });

  const [isSessionExpired, setIsSessionExpired] = useState(false);

  useEffect(() => onSessionExpired(() => setIsSessionExpired(true)), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      profile,
      isSessionExpired,
      login: (newToken: string) => {
        setStoredToken(newToken);
        setToken(newToken);
        setProfile(decodeProfile(newToken));
        setIsSessionExpired(false);
      },
      logout: () => {
        clearStoredToken();
        setToken(null);
        setProfile(null);
        setIsSessionExpired(false);
        // Een volgende gebruiker in dit tabblad mag geen gegevens van de vorige zien.
        queryClient.clear();
      },
    }),
    [token, profile, isSessionExpired, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
