import { createContext, useContext, useEffect, useState } from 'react';
import { api, isJwtExpired } from '../api/client';

const AuthContext = createContext(null);

function readInitialToken() {
  const saved = localStorage.getItem('krikbuzz_token');
  if (!saved || isJwtExpired(saved)) {
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    return null;
  }
  return saved;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readInitialToken);
  const [user, setUser] = useState(() => {
    if (!readInitialToken()) return null;
    try {
      const saved = localStorage.getItem('krikbuzz_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  const clearSession = () => {
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    const handleExpired = () => clearSession();
    window.addEventListener('krikbuzz:auth-expired', handleExpired);
    return () => window.removeEventListener('krikbuzz:auth-expired', handleExpired);
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    api
      .get('/api/auth/me')
      .then((res) => {
        if (!cancelled) {
          setUser(res.data);
          localStorage.setItem('krikbuzz_user', JSON.stringify(res.data));
        }
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    localStorage.setItem('krikbuzz_token', res.data.token);
    localStorage.setItem('krikbuzz_user', JSON.stringify(res.data.user));
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const signup = async (name, email, password) => {
    const res = await api.post('/api/auth/signup', { name, email, password });
    localStorage.setItem('krikbuzz_token', res.data.token);
    localStorage.setItem('krikbuzz_user', JSON.stringify(res.data.user));
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout: clearSession, isAdmin: user?.role === 'ADMIN' }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
