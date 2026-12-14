import React, { createContext, useContext, useState, useEffect } from 'react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export const SOVEREIGN_MASTER_EMAIL = 'adwaithdashuae@gmail.com';
export const SOVEREIGN_AUTHORIZED_EMAILS = [
  'adwaithdashuae@gmail.com',
  'muhammadshefin64@gmail.com'
];

/**
 * Offline Sovereign Identity
 * --------------------------
 * Replaces Firebase Auth entirely. The session lives in localStorage on the
 * user's own device — no external identity provider, no API keys, no cost.
 * The locally signed-in principal is always the Sovereign Master.
 */
export interface SovereignUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  getIdToken: () => Promise<string>;
}

const SESSION_KEY = 'jarvis-os-sovereign-session';

function makeSovereignUser(email = SOVEREIGN_MASTER_EMAIL): SovereignUser {
  const isMaster = SOVEREIGN_AUTHORIZED_EMAILS.includes(email.trim().toLowerCase());
  return {
    uid: `sovereign-local-${btoa(email).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`,
    email,
    displayName: isMaster ? 'Adwaith Das (Leo)' : 'Observer',
    photoURL: null,
    getIdToken: async () => `local.sovereign.${btoa(`${email}:${Date.now()}`).replace(/[^a-zA-Z0-9]/g, '')}`,
  };
}

function readSession(): SovereignUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? makeSovereignUser(JSON.parse(raw).email) : null;
  } catch {
    return null;
  }
}

interface AuthContextType {
  user: SovereignUser | null;
  idToken: string | null;
  accessToken: string | null;
  needsAuth: boolean;
  loading: boolean;
  isMaster: boolean;
  sovereignEmail: string;
  signInWithGoogle: () => Promise<{ user: SovereignUser; accessToken: string } | null>;
  signOut: () => Promise<void>;
  requireAuth: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  idToken: null,
  accessToken: null,
  needsAuth: true,
  loading: true,
  isMaster: true,
  sovereignEmail: SOVEREIGN_MASTER_EMAIL,
  signInWithGoogle: async () => null,
  signOut: async () => {},
  requireAuth: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SovereignUser | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);

  const isMaster = user
    ? SOVEREIGN_AUTHORIZED_EMAILS.includes(user.email?.trim().toLowerCase() || '')
    : true;

  useEffect(() => {
    // Restore a local sovereign session if one exists; otherwise wait for an
    // explicit sign-in. No network, no external identity provider.
    const existing = readSession();
    if (existing) {
      setUser(existing);
      existing.getIdToken().then((token) => {
        setIdToken(token);
        setAccessToken(token);
        setNeedsAuth(false);
        setLoading(false);
        fetch('/api/auth/sync-user', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            email: existing.email,
            displayName: existing.displayName || 'Master Adwaith Das (Leo)',
          }),
        }).catch(() => {});
      });
    } else {
      setLoading(false);
    }
  }, []);

  const signInWithGoogle = async () => {
    try {
      jarvisAudio.playSound('blip');
      // Offline sovereign sign-in: identity is established locally.
      const localUser = makeSovereignUser();
      localStorage.setItem(SESSION_KEY, JSON.stringify({ email: localUser.email }));
      setUser(localUser);
      const token = await localUser.getIdToken();
      setAccessToken(token);
      setIdToken(token);
      setNeedsAuth(false);

      fetch('/api/auth/sync-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: localUser.email,
          displayName: localUser.displayName,
        }),
      }).catch(() => {});

      jarvisAudio.speakJarvis('Sovereign offline session established. All systems local, Master Leo. Welcome back.');
      return { user: localUser, accessToken: token };
    } catch {
      return null;
    }
  };

  const signOut = async () => {
    try {
      localStorage.removeItem(SESSION_KEY);
      setUser(null);
      setIdToken(null);
      setAccessToken(null);
      setNeedsAuth(true);
      jarvisAudio.playSound('blip');
      jarvisAudio.speakJarvis('Sovereign session closed. Local credentials purged from device storage.');
    } catch (error) {
      console.warn('Sign-out notice:', error);
    }
  };

  const requireAuth = () => {
    // Offline session tokens are always available locally.
    if (!user) {
      setNeedsAuth(true);
      setAccessToken(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        idToken,
        accessToken,
        needsAuth,
        loading,
        isMaster,
        sovereignEmail: SOVEREIGN_MASTER_EMAIL,
        signInWithGoogle,
        signOut,
        requireAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
