import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setUnauthorizedHandler, tokenStore } from '../api/client.js';
import { authApi } from '../api/endpoints.js';
import { useI18n } from '../i18n/LanguageContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(Boolean(tokenStore.get()));
  const { setLang } = useI18n();

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  // Restore the session on page load.
  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then(({ user: current }) => setUser(current))
      .catch(() => tokenStore.clear())
      .finally(() => setInitializing(false));
  }, []);

  const startSession = useCallback(
    ({ token, user: account }) => {
      tokenStore.set(token);
      setUser(account);
      if (account.role === 'citizen') setLang(account.preferredLanguage);
      return account;
    },
    [setLang],
  );

  const login = useCallback(async (credentials) => startSession(await authApi.login(credentials)), [startSession]);
  const register = useCallback(async (payload) => startSession(await authApi.register(payload)), [startSession]);

  /** Saves profile preferences (language, mobile number, SMS opt-in) and refreshes the signed-in user. */
  const updatePreferences = useCallback(async (payload) => {
    const { user: updated } = await authApi.updatePreferences(payload);
    setUser(updated);
    return updated;
  }, []);

  const value = useMemo(
    () => ({ user, initializing, login, register, logout, updatePreferences, isAdmin: user?.role === 'admin' }),
    [user, initializing, login, register, logout, updatePreferences],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
