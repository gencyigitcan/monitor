"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  isSetupComplete: boolean;
  isLoading: boolean;
  email: string | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSetupComplete, setIsSetupComplete] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [email, setEmail] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          isAuthenticated: boolean;
          isSetupComplete: boolean;
          email: string | null;
        };
        if (cancelled) return;
        setIsAuthenticated(data.isAuthenticated);
        setIsSetupComplete(data.isSetupComplete);
        setEmail(data.email);
      })
      .catch(() => {
        if (!cancelled) setIsAuthenticated(false);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (userEmail: string, password: string): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, password }),
      });
      const data = (await res.json()) as { ok?: boolean; email?: string; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error };
      }
      setIsAuthenticated(true);
      setIsSetupComplete(true);
      setEmail(data.email ?? userEmail);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  };

  const register = async (userEmail: string, password: string): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, password }),
      });
      const data = (await res.json()) as { ok?: boolean; email?: string; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error };
      }
      setIsSetupComplete(true);
      setIsAuthenticated(true);
      setEmail(data.email ?? userEmail);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setIsAuthenticated(false);
      setEmail(null);
      router.push('/');
    }
  };

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, isSetupComplete, isLoading, email, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};
