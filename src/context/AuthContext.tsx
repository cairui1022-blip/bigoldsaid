import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  clearAllInMemoryTokens,
  registerFirebaseAuthBridge,
  setAdminBearerToken,
  setUserBearerToken,
} from '../lib/authTokenStore.ts';
import { invalidateApiCache } from '../lib/api.ts';

const FIREBASE_SESSION_HINT_KEY = 'bigold_firebase_session_hint_v1';

type FirebaseClient = {
  authMod: typeof import('firebase/auth');
  firebaseMod: typeof import('../lib/firebase.ts');
};

let firebaseClientPromise: Promise<FirebaseClient> | null = null;

function loadFirebaseClient(): Promise<FirebaseClient> {
  if (!firebaseClientPromise) {
    firebaseClientPromise = Promise.all([
      import('firebase/auth'),
      import('../lib/firebase.ts'),
    ]).then(([authMod, firebaseMod]) => {
      registerFirebaseAuthBridge({
        getUid: () => firebaseMod.auth.currentUser?.uid ?? null,
        getIdToken: () =>
          firebaseMod.auth.currentUser
            ? firebaseMod.auth.currentUser.getIdToken()
            : Promise.resolve(null),
      });
      return { authMod, firebaseMod };
    }).catch((err) => {
      firebaseClientPromise = null;
      throw err;
    });
  }
  return firebaseClientPromise;
}

export interface AppUser {
  uid: string;
  email: string | null;
  phone: string | null;
  displayName: string | null;
  role: 'user' | 'admin';
  authProvider: 'firebase' | 'phone' | 'admin_passcode';
}

interface AuthResponsePayload {
  token: string;
  user: {
    uid: string;
    email: string | null;
    phone: string | null;
    name: string | null;
    role: 'user' | 'admin';
    authProvider: 'firebase' | 'phone' | 'admin_passcode';
  };
}

interface AuthContextValue {
  user: AppUser | null;
  adminSessionUser: AppUser | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  registerWithPhone: (params: {
    countryCode: string;
    phone: string;
    password: string;
    displayName?: string;
  }) => Promise<boolean>;
  loginWithPhone: (params: {
    countryCode: string;
    phone: string;
    password: string;
  }) => Promise<boolean>;
  setupAdminPasscode: (passcode: string) => Promise<boolean>;
  loginAdminWithPasscode: (passcode: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<AppUser | null>(null);
  const [phoneUser, setPhoneUser] = useState<AppUser | null>(null);
  const [adminSessionUser, setAdminSessionUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const firebaseUnsubRef = useRef<(() => void) | null>(null);
  const firebaseListenerPromiseRef = useRef<Promise<void> | null>(null);

  const syncFirebaseProfile = useCallback(async (idToken: string, fallback: {
    uid: string;
    email: string | null;
    displayName: string | null;
  }): Promise<AppUser> => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          uid: string;
          email: string | null;
          phone: string | null;
          name: string | null;
          role: 'user' | 'admin';
        };
        return {
          uid: data.uid,
          email: data.email ?? fallback.email,
          phone: data.phone ?? null,
          displayName: data.name ?? fallback.displayName,
          role: data.role === 'admin' ? 'admin' : 'user',
          authProvider: 'firebase',
        };
      }
    } catch {
      // Fallback to Firebase client profile
    }
    return {
      uid: fallback.uid,
      email: fallback.email,
      phone: null,
      displayName: fallback.displayName,
      role: 'user',
      authProvider: 'firebase',
    };
  }, []);

  const ensureFirebaseListener = useCallback(() => {
    if (firebaseUnsubRef.current) return Promise.resolve();
    if (firebaseListenerPromiseRef.current) return firebaseListenerPromiseRef.current;
    firebaseListenerPromiseRef.current = loadFirebaseClient()
      .then(({ authMod, firebaseMod }) => {
        if (firebaseUnsubRef.current) return;
        firebaseUnsubRef.current = authMod.onAuthStateChanged(
          firebaseMod.auth,
          async (nextUser) => {
            if (nextUser) {
              try {
                localStorage.setItem(FIREBASE_SESSION_HINT_KEY, '1');
              } catch {
                // ignore storage errors
              }
              try {
                const token = await nextUser.getIdToken();
                const synced = await syncFirebaseProfile(token, {
                  uid: nextUser.uid,
                  email: nextUser.email,
                  displayName: nextUser.displayName,
                });
                setFirebaseUser(synced);
              } catch {
                setFirebaseUser({
                  uid: nextUser.uid,
                  email: nextUser.email,
                  phone: null,
                  displayName: nextUser.displayName,
                  role: 'user',
                  authProvider: 'firebase',
                });
              }
            } else {
              try {
                localStorage.removeItem(FIREBASE_SESSION_HINT_KEY);
              } catch {
                // ignore storage errors
              }
              setFirebaseUser(null);
            }
            setLoading(false);
          }
        );
      })
      .catch(() => {
        setLoading(false);
      })
      .finally(() => {
        firebaseListenerPromiseRef.current = null;
      });
    return firebaseListenerPromiseRef.current;
  }, [syncFirebaseProfile]);

  useEffect(() => {
    let hasHint = false;
    try {
      hasHint = localStorage.getItem(FIREBASE_SESSION_HINT_KEY) === '1';
    } catch {
      hasHint = false;
    }
    if (!hasHint) {
      setLoading(false);
      return;
    }
    void ensureFirebaseListener();
    return () => {
      firebaseUnsubRef.current?.();
      firebaseUnsubRef.current = null;
    };
  }, [ensureFirebaseListener]);

  const user: AppUser | null = phoneUser ?? firebaseUser;
  const isAdmin = Boolean(
    adminSessionUser?.role === 'admin' ||
      firebaseUser?.role === 'admin' ||
      phoneUser?.role === 'admin'
  );

  const openAuthModal = useCallback(() => {
    setAuthError(null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      const { authMod, firebaseMod } = await loadFirebaseClient();
      void ensureFirebaseListener();
      const result = await authMod.signInWithPopup(firebaseMod.auth, firebaseMod.googleAuthProvider);
      try {
        localStorage.setItem(FIREBASE_SESSION_HINT_KEY, '1');
      } catch {
        // ignore storage errors
      }
      const token = await result.user.getIdToken();
      const synced = await syncFirebaseProfile(token, {
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
      });
      setUserBearerToken(null);
      setPhoneUser(null);
      setFirebaseUser(synced);
      invalidateApiCache();
      setAuthModalOpen(false);
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google 登录失败，请重试';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
      return false;
    }
  };

  const registerWithPhone = async (params: {
    countryCode: string;
    phone: string;
    password: string;
    displayName?: string;
  }): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/phone/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<AuthResponsePayload> & {
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || '手机号注册失败，请检查输入信息。');
        return false;
      }
      setUserBearerToken(data.token);
      setPhoneUser({
        uid: data.user.uid,
        email: data.user.email,
        phone: data.user.phone,
        displayName: data.user.name,
        role: data.user.role,
        authProvider: 'phone',
      });
      invalidateApiCache();
      setAuthModalOpen(false);
      return true;
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : '网络异常，手机号注册失败。');
      return false;
    }
  };

  const loginWithPhone = async (params: {
    countryCode: string;
    phone: string;
    password: string;
  }): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/phone/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<AuthResponsePayload> & {
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || '手机号或密码错误。');
        return false;
      }
      setUserBearerToken(data.token);
      setPhoneUser({
        uid: data.user.uid,
        email: data.user.email,
        phone: data.user.phone,
        displayName: data.user.name,
        role: data.user.role,
        authProvider: 'phone',
      });
      invalidateApiCache();
      setAuthModalOpen(false);
      return true;
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : '网络异常，手机号登录失败。');
      return false;
    }
  };

  const setupAdminPasscode = async (passcode: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<AuthResponsePayload> & {
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || '初始化管理员密码失败。');
        return false;
      }
      setAdminBearerToken(data.token);
      setAdminSessionUser({
        uid: data.user.uid,
        email: data.user.email,
        phone: data.user.phone,
        displayName: data.user.name,
        role: 'admin',
        authProvider: 'admin_passcode',
      });
      invalidateApiCache();
      return true;
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : '初始化管理员密码失败。');
      return false;
    }
  };

  const loginAdminWithPasscode = async (passcode: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<AuthResponsePayload> & {
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.error || '管理员密码不正确。');
        return false;
      }
      setAdminBearerToken(data.token);
      setAdminSessionUser({
        uid: data.user.uid,
        email: data.user.email,
        phone: data.user.phone,
        displayName: data.user.name,
        role: 'admin',
        authProvider: 'admin_passcode',
      });
      invalidateApiCache();
      return true;
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : '管理员登录失败。');
      return false;
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    setUserBearerToken(null);
    setPhoneUser(null);
    try {
      localStorage.removeItem(FIREBASE_SESSION_HINT_KEY);
    } catch {
      // ignore storage errors
    }
    if (firebaseClientPromise) {
      try {
        const { authMod, firebaseMod } = await firebaseClientPromise;
        if (firebaseMod.auth.currentUser) {
          await authMod.signOut(firebaseMod.auth);
          setFirebaseUser(null);
        }
      } catch {
        setFirebaseUser(null);
      }
    }
    invalidateApiCache();
  };

  const signOutAdmin = async () => {
    setAuthError(null);
    setAdminBearerToken(null);
    setAdminSessionUser(null);
    if (firebaseClientPromise && firebaseUser?.role === 'admin') {
      try {
        localStorage.removeItem(FIREBASE_SESSION_HINT_KEY);
      } catch {
        // ignore storage errors
      }
      try {
        const { authMod, firebaseMod } = await firebaseClientPromise;
        if (firebaseMod.auth.currentUser) {
          await authMod.signOut(firebaseMod.auth);
          setFirebaseUser(null);
        }
      } catch {
        setFirebaseUser(null);
      }
    }
    clearAllInMemoryTokens();
    setPhoneUser(null);
    invalidateApiCache();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        adminSessionUser,
        isAdmin,
        loading,
        authError,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        clearAuthError,
        signInWithGoogle,
        registerWithPhone,
        loginWithPhone,
        setupAdminPasscode,
        loginAdminWithPasscode,
        signOutUser,
        signOutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
