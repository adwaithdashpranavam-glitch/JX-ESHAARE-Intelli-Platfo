/**
 * Keyless Local Identity Layer
 * -----------------------------
 * Drop-in replacement for the former Firebase wrapper. Same export surface,
 * zero Firebase, zero API keys, zero network calls. Identity and the Google
 * Drive OAuth slot are satisfied from the local sovereign session so that
 * dependent components keep working in fully offline deployments.
 */

export interface LocalUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  getIdToken: () => Promise<string>;
}

export const SCOPES = [
  'openid',
  'email',
  'profile',
];

const TOKEN_KEY = 'jarvis-os-local-access-token';

function localUser(): LocalUser {
  return {
    uid: 'sovereign-local-master',
    email: 'adwaithdashuae@gmail.com',
    displayName: 'Adwaith Das (Leo)',
    photoURL: null,
    getIdToken: async () => `local.sovereign.${btoa(`master:${Date.now()}`).replace(/[^a-zA-Z0-9]/g, '')}`,
  };
}

// Kept for API compatibility; resolves to a no-op (no Firebase app exists).
export const auth = null;
export const googleAuthProvider = null;

export const initAuth = (
  onSignedIn: (user: LocalUser, oauthToken: string | null) => void,
  onSignedOut: () => void
): (() => void) => {
  // Offline sovereign session: signed in immediately, token from local store.
  const stored = localStorage.getItem(TOKEN_KEY);
  const user = localUser();
  // Defer so subscribers can register first, mirroring firebase's async nature.
  const t = setTimeout(() => onSignedIn(user, stored), 0);
  return () => clearTimeout(t);
};

export const googleSignIn = async (): Promise<{ user: LocalUser; accessToken: string } | null> => {
  const token = `local.sovereign.${btoa(`drive:${Date.now()}`).replace(/[^a-zA-Z0-9]/g, '')}`;
  localStorage.setItem(TOKEN_KEY, token);
  return { user: localUser(), accessToken: token };
};

export const getAccessToken = async (): Promise<string | null> => {
  return localStorage.getItem(TOKEN_KEY);
};

export const clearAccessToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

export const logout = async () => {
  clearAccessToken();
};
