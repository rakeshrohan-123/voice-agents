import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import type { PlanId } from '../lib/types';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  role: 'admin' | 'user';
  plan: PlanId;
  callsUsed: number;
  callsLimit: number; // -1 = unlimited
  minutesUsed: number;
  minutesLimit: number; // -1 = unlimited
  credits: number;
  joinedAt: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  company: string;
  phone: string;
  password: string;
}

interface AuthContextValue {
  user: SessionUser | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<{ ok: boolean; error?: string }>;
  signup: (payload: SignupPayload) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateUser: (patch: Partial<SessionUser>) => void;
  consumeCall: (count?: number) => boolean;
  switchRole: (role: 'admin' | 'user') => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const SESSION_KEY = 'vayu_session';
const TOKEN_KEY = 'voice_agents_token';

/**
 * Real authentication against the FastAPI backend.
 * Set VITE_REAL_AUTH=false only for design previews without a backend.
 */
const REAL_AUTH = import.meta.env.VITE_REAL_AUTH !== 'false';

interface ApiUser {
  id: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  role: string;
  plan: PlanId;
  callsUsed: number;
  callsLimit: number;
  minutesUsed: number;
  minutesLimit: number;
  credits: number;
  joinedAt: string;
}

function fromApiUser(me: ApiUser): SessionUser {
  return {
    id: String(me.id),
    name: me.name,
    email: me.email,
    company: me.company,
    phone: me.phone ?? '',
    role: me.role === 'admin' ? 'admin' : 'user',
    plan: (me.plan as PlanId) ?? 'trial',
    callsUsed: me.callsUsed ?? 0,
    callsLimit: me.callsLimit ?? 100,
    minutesUsed: me.minutesUsed ?? 0,
    minutesLimit: me.minutesLimit ?? 60,
    credits: me.credits ?? 60,
    joinedAt: me.joinedAt ?? new Date().toISOString(),
  };
}

function readStoredSession(): { user: SessionUser | null; token: string | null } {
  const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
  const token = localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  if (!raw) return { user: null, token };
  try {
    return { user: JSON.parse(raw) as SessionUser, token };
  } catch {
    return { user: null, token };
  }
}

function makeLocalUser(email: string, name?: string, company?: string): SessionUser {
  return {
    id: 'usr_' + Math.random().toString(36).slice(2, 9),
    name: name || email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    email,
    company: company || 'My Organization',
    phone: '',
    role: 'user',
    plan: 'trial',
    callsUsed: 0,
    callsLimit: 100,
    minutesUsed: 0,
    minutesLimit: 60,
    credits: 60,
    joinedAt: new Date().toISOString(),
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = readStoredSession();
    setUser(stored.user);
    setToken(stored.token);

    if (!REAL_AUTH || !stored.user || !stored.token) {
      if (REAL_AUTH && stored.user && !stored.token) {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        setUser(null);
      }
      setLoading(false);
      return;
    }

    // Validate the persisted token against the backend before trusting it.
    let cancelled = false;
    api
      .get<ApiUser>('/auth/me')
      .then((resp) => {
        if (cancelled) return;
        const mapped = fromApiUser(resp.data);
        setUser(mapped);
        const store = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
        store.setItem(SESSION_KEY, JSON.stringify(mapped));
      })
      .catch((err: { response?: { status?: number } }) => {
        if (cancelled) return;
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem(SESSION_KEY);
          localStorage.removeItem(TOKEN_KEY);
          sessionStorage.removeItem(SESSION_KEY);
          sessionStorage.removeItem(TOKEN_KEY);
          setUser(null);
          setToken(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((nextUser: SessionUser | null, nextToken: string | null, remember: boolean) => {
    const store = remember ? localStorage : sessionStorage;
    const other = remember ? sessionStorage : localStorage;
    other.removeItem(SESSION_KEY);
    other.removeItem(TOKEN_KEY);
    if (nextUser) store.setItem(SESSION_KEY, JSON.stringify(nextUser));
    else store.removeItem(SESSION_KEY);
    if (nextToken) store.setItem(TOKEN_KEY, nextToken);
    else store.removeItem(TOKEN_KEY);
    setUser(nextUser);
    setToken(nextToken);
  }, []);

  const login = useCallback(
    async (email: string, password: string, remember = true): Promise<{ ok: boolean; error?: string }> => {
      const normalized = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { ok: false, error: 'Enter a valid email address.' };
      if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

      if (REAL_AUTH) {
        try {
          const resp = await api.post('/auth/login', { email: normalized, password });
          const accessToken = resp.data?.access_token as string | undefined;
          if (!accessToken) return { ok: false, error: 'The server did not return a session token.' };
          const nextUser = resp.data?.user ? fromApiUser(resp.data.user as ApiUser) : makeLocalUser(normalized);
          persist(nextUser, accessToken, remember);
          return { ok: true };
        } catch (err) {
          const detail = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail;
          return { ok: false, error: detail || 'Unable to sign in. Check your credentials and try again.' };
        }
      }

      persist(makeLocalUser(normalized), `session_${Date.now()}`, remember);
      return { ok: true };
    },
    [persist],
  );

  const signup = useCallback(
    async (payload: SignupPayload): Promise<{ ok: boolean; error?: string }> => {
      if (REAL_AUTH) {
        try {
          const resp = await api.post('/auth/signup', {
            name: payload.name,
            email: payload.email,
            company: payload.company,
            phone: payload.phone,
            password: payload.password,
          });
          const accessToken = resp.data?.access_token as string | undefined;
          if (!accessToken) return { ok: false, error: 'The server did not return a session token.' };
          const nextUser = resp.data?.user ? fromApiUser(resp.data.user as ApiUser) : makeLocalUser(payload.email, payload.name, payload.company);
          persist(nextUser, accessToken, true);
          return { ok: true };
        } catch (err) {
          const detail = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail;
          return { ok: false, error: detail || 'Unable to create your account right now.' };
        }
      }

      const nextUser = makeLocalUser(payload.email, payload.name, payload.company);
      nextUser.phone = payload.phone;
      persist(nextUser, `session_${Date.now()}`, true);
      return { ok: true };
    },
    [persist],
  );

  const logout = useCallback(() => {
    persist(null, null, true);
  }, [persist]);

  const updateUser = useCallback((patch: Partial<SessionUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      const store = localStorage.getItem(SESSION_KEY) ? localStorage : sessionStorage;
      store.setItem(SESSION_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const consumeCall = useCallback(
    (count = 1): boolean => {
      if (!user) return false;
      if (user.callsLimit !== -1 && user.callsUsed + count > user.callsLimit) return false;
      updateUser({ callsUsed: user.callsUsed + count });
      return true;
    },
    [user, updateUser],
  );

  /** Dev-only preview helper; the real role comes from the backend JWT. */
  const switchRole = useCallback(
    (role: 'admin' | 'user') => {
      updateUser({ role });
    },
    [updateUser],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: !!user,
      loading,
      login,
      signup,
      logout,
      updateUser,
      consumeCall,
      switchRole,
    }),
    [user, token, loading, login, signup, logout, updateUser, consumeCall, switchRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
