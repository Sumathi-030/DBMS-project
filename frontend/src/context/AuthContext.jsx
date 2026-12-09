import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as authApi from '../api/auth';
import { onUnauthorized, tokenStore } from '../api/client';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // 'loading' while a saved token is being checked, then 'authed' or 'anonymous'.
  const [status, setStatus] = useState(() => (tokenStore.get() ? 'loading' : 'anonymous'));
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const locationRef = useRef(location);
  locationRef.current = location;

  // Restore the session from a saved token.
  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then((u) => {
        setUser(u);
        setStatus('authed');
      })
      .catch(() => {
        tokenStore.clear();
        setStatus('anonymous');
      });
  }, []);

  // Any 401 from the API (expired token) lands here.
  useEffect(() => {
    onUnauthorized(() => {
      setUser(null);
      setStatus('anonymous');
      toast.info('Your session ended. Sign in again to continue.');
      navigate('/login', { replace: true, state: { from: locationRef.current } });
    });
  }, [navigate, toast]);

  const login = useCallback(async ({ email, password }) => {
    const token = await authApi.login({ email, password });
    tokenStore.set(token);
    const u = await authApi.me();
    setUser(u);
    setStatus('authed');
    return u;
  }, []);

  const register = useCallback(
    async ({ username, email, password }) => {
      await authApi.register({ username, email, password });
      return login({ email, password });
    },
    [login],
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo(
    () => ({ user, status, isAuthed: status === 'authed', login, register, logout }),
    [user, status, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
