import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TOKEN_KEY, parseError } from '../api/client.js';
import { authApi } from '../api/applications.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const [error, setError] = useState('');

  // If we have a saved token, ask the API who we are. Only a 401 means the token is bad;
  // a network or server error keeps it, so a short outage doesn't log people out.
  const restoreSession = useCallback(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    authApi
      .me()
      .then(({ user }) => setUser(user))
      .catch((err) => {
        if (err.response?.status === 401) localStorage.removeItem(TOKEN_KEY);
        else setError(parseError(err).message);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { restoreSession(); }, [restoreSession]);

  const retry = useCallback(() => {
    setError('');
    setLoading(true);
    restoreSession();
  }, [restoreSession]);

  const handleAuth = ({ token, user }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setError('');
    setUser(user);
  };

  const login = useCallback(async (creds) => handleAuth(await authApi.login(creds)), []);
  const register = useCallback(async (data) => handleAuth(await authApi.register(data)), []);
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, retry, login, register, logout }),
    [user, loading, error, retry, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
