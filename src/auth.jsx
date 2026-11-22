import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { api, setToken } from './api.js';
import { firebaseAuth } from './firebase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [identity, setIdentity] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async (user) => {
    if (!user) {
      setToken(null);
      setIdentity(null);
      return null;
    }
    try {
      const token = await user.getIdToken();
      setToken(token);
      const me = await api.get('/me');
      setIdentity(me);
      return me;
    } catch (firstErr) {
      // Force-refresh ID token once (handles hour expiry / clock skew).
      try {
        const token = await user.getIdToken(true);
        setToken(token);
        const me = await api.get('/me');
        setIdentity(me);
        return me;
      } catch {
        // Keep Firebase session; clear app identity so UI can re-auth if needed.
        // Do not wipe Firebase — user may still be signed in for a retry.
        if (firstErr?.status === 401 || firstErr?.code === 'unauthenticated') {
          setIdentity(null);
        }
        return null;
      }
    }
  }, []);

  useEffect(() => {
    const auth = firebaseAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      try {
        await loadMe(user);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, [loadMe]);

  const refresh = useCallback(async () => {
    const user = firebaseAuth().currentUser;
    if (!user) {
      setIdentity(null);
      setLoading(false);
      return null;
    }
    setLoading(true);
    try {
      return await loadMe(user);
    } finally {
      setLoading(false);
    }
  }, [loadMe]);

  const establishSession = useCallback(async (firebaseUser) => {
    const body = {
      name: firebaseUser?.displayName || undefined,
      email: firebaseUser?.email || undefined,
      phone: firebaseUser?.phoneNumber || undefined,
    };
    try {
      await api.post('/auth/session', body);
    } catch {
      /* staff or already provisioned */
    }
  }, []);

  const signInWithToken = useCallback(
    async (token, { user, asPatient = true } = {}) => {
      setToken(token);
      let me = await api.get('/me').catch(() => null);

      if (asPatient && me?.type === 'patient') {
        await establishSession(user || firebaseAuth().currentUser);
        me = await api.get('/me');
      }

      setIdentity(me);
      setLoading(false);
      return me;
    },
    [establishSession]
  );

  const signOut = useCallback(async () => {
    setToken(null);
    setIdentity(null);
    try {
      await firebaseAuth().signOut();
    } catch {
      /* ignore */
    }
  }, []);

  const patient = identity?.type === 'patient' ? identity.patient : null;

  const value = {
    identity,
    loading,
    isStaff: identity?.type === 'staff',
    isPatient: identity?.type === 'patient',
    staff: identity?.staff || null,
    patient,
    needsPhoneLink: Boolean(patient?.needsPhoneLink || (patient && !patient.phone)),
    can: (key) => Boolean(identity?.staff?.grantedModules?.includes(key)),
    canAny: (...keys) => {
      const list = keys.flat().filter(Boolean);
      const granted = identity?.staff?.grantedModules || [];
      return list.some((key) => granted.includes(key));
    },
    signInWithToken,
    signOut,
    refresh,
    establishSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
