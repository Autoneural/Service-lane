import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, adminApi, getAdminToken } from '../services/api';
import type { AdminUser } from './adminTypes';

interface AdminAuthValue {
  user: AdminUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<AdminUser>;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthValue | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!getAdminToken()) {
      setReady(true);
      return;
    }
    adminApi
      .me()
      .then((result) => {
        if (!cancelled) setUser(result.user);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          adminApi.logout();
          if (!cancelled) setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const signedIn = await adminApi.login(email, password);
    setUser(signedIn);
    return signedIn;
  }, []);

  const logout = useCallback(() => {
    adminApi.logout();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, login, logout }), [user, ready, login, logout]);

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
};

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}