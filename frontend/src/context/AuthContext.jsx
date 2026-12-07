import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  loginRequest,
  registerRequest,
  logoutRequest,
  meRequest,
} from '../services/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount (cookie or stored token).
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await meRequest();
        if (active) setUser(me);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistToken = (token) => {
    if (token) localStorage.setItem('token', token);
  };

  const login = useCallback(async (credentials) => {
    const { user: u, token } = await loginRequest(credentials);
    persistToken(token);
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (payload) => {
    const { user: u, token } = await registerRequest(payload);
    persistToken(token);
    setUser(u);
    return u;
  }, []);

  // Used by the Google OAuth callback page once it has a token.
  const completeGoogleLogin = useCallback(async (token) => {
    persistToken(token);
    const me = await meRequest();
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      /* ignore network errors on logout */
    }
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  const value = { user, loading, login, register, logout, completeGoogleLogin, setUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
