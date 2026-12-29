import { jwtDecode } from 'jwt-decode';
import { getStoredToken } from './tokenStorage';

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

export function decodeProfile(token: string): AuthProfile | null {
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

export function getStoredProfile(): AuthProfile | null {
  const token = getStoredToken();
  return token ? decodeProfile(token) : null;
}

/** Het e-mailadres van wie er nu is ingelogd, ook buiten React en als er in een ander tabblad is gewisseld. */
export function getStoredEmail(): string | null {
  return getStoredProfile()?.email ?? null;
}
