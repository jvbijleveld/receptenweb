import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { onSessionExpired } from '../api/client';
import { clearSavedData } from '../offline/savedData';
import { decodeProfile, getStoredProfile, type AuthProfile } from './profile';
import { clearStoredToken, getStoredToken, setStoredToken } from './tokenStorage';

interface AuthContextValue {
  token: string | null;
  profile: AuthProfile | null;
  /** De API accepteert het token niet meer; de pagina blijft staan tot er opnieuw is ingelogd. */
  isSessionExpired: boolean;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [profile, setProfile] = useState<AuthProfile | null>(getStoredProfile);

  const [isSessionExpired, setIsSessionExpired] = useState(false);

  useEffect(() => onSessionExpired(() => setIsSessionExpired(true)), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      profile,
      isSessionExpired,
      login: (newToken: string) => {
        const newProfile = decodeProfile(newToken);
        // Ook zonder uitloggen kan er iemand anders inloggen, via de dialoog bij een verlopen sessie.
        clearSavedData(newProfile?.email);
        if (newProfile?.email !== profile?.email) {
          queryClient.clear();
        }
        setStoredToken(newToken);
        setToken(newToken);
        setProfile(newProfile);
        setIsSessionExpired(false);
      },
      logout: () => {
        clearStoredToken();
        setToken(null);
        setProfile(null);
        setIsSessionExpired(false);
        // Een volgende gebruiker mag geen gegevens van de vorige zien, ook niet offline.
        clearSavedData();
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
