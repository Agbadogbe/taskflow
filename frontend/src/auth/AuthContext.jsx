import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, onUnauthorized, tokenStore } from '../api/client';

const AuthContext = createContext(null);

/** Session : le jeton est gardé dans localStorage, donc la session survit à un rechargement jusqu'à la déconnexion. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(tokenStore.get()));
  const [expired, setExpired] = useState(false);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    onUnauthorized(() => {
      tokenStore.clear();
      setUser(null);
      setExpired(true);
    });
    if (!tokenStore.get()) return;
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => tokenStore.clear())
      .finally(() => setChecking(false));
  }, []);

  const startSession = useCallback(({ user: u, token }) => {
    tokenStore.set(token);
    setExpired(false);
    setUser(u);
  }, []);

  const value = useMemo(
    () => ({
      user,
      checking,
      expired,
      isLoggedIn: Boolean(user),
      login: async (credentials) => startSession(await api.login(credentials)),
      register: async (data) => startSession(await api.register(data)),
      startSession,
      setUser,
      logout,
    }),
    [user, checking, expired, startSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
