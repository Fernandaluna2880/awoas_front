import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { UNAUTHORIZED_EVENT } from '../api/axiosClient';
import { normalizarAuth } from '../api/adapters';
import { authApi } from '../api/geotourApi';
import { AUTH_STORAGE_KEY, TWO_FACTOR_CHALLENGE_KEY } from '../api/storage';

const AuthContext = createContext(null);

function readSessionFromStorage() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed?.token || !(parsed?.usuario || parsed?.user)) return null;

    return normalizarAuth(parsed);
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

function readChallengeFromStorage() {
  try {
    const raw = sessionStorage.getItem(TWO_FACTOR_CHALLENGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed?.challengeToken) return null;

    return parsed;
  } catch {
    sessionStorage.removeItem(TWO_FACTOR_CHALLENGE_KEY);
    return null;
  }
}

/**
 * Proveedor global del estado de autenticacion.
 * - Session JWT: LocalStorage para sobrevivir recargas.
 * - Challenge 2FA: SessionStorage, solo vive durante el flujo de verificacion.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSessionFromStorage);
  const [twoFactorChallenge, setTwoFactorChallenge] = useState(readChallengeFromStorage);

  const clearTwoFactorChallenge = useCallback(() => {
    sessionStorage.removeItem(TWO_FACTOR_CHALLENGE_KEY);
    setTwoFactorChallenge(null);
  }, []);

  const persistSession = useCallback((authResponse) => {
    const normalizada = normalizarAuth(authResponse);
    const nextSession = {
      token: normalizada.token,
      tokenType: normalizada.tokenType,
      expiresIn: normalizada.expiresIn,
      usuario: normalizada.usuario,
      user: normalizada.user,
    };

    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);

    return nextSession;
  }, []);

  const login = useCallback(
    async (credentials) => {
      const { data } = await authApi.login(credentials);

      if (data.requiresTwoFactor) {
        const pending = {
          challengeToken: data.challengeToken,
          usuario: data.usuario,
        };
        sessionStorage.setItem(TWO_FACTOR_CHALLENGE_KEY, JSON.stringify(pending));
        setTwoFactorChallenge(pending);
        return data;
      }

      clearTwoFactorChallenge();
      return persistSession(data);
    },
    [clearTwoFactorChallenge, persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await authApi.register(payload);
      clearTwoFactorChallenge();
      return persistSession(data);
    },
    [clearTwoFactorChallenge, persistSession]
  );

  const verifyTwoFactor = useCallback(
    async (code) => {
      if (!twoFactorChallenge?.challengeToken) {
        throw new Error('No hay una verificacion 2FA pendiente');
      }

      const { data } = await authApi.verify2fa(code, twoFactorChallenge.challengeToken);
      clearTwoFactorChallenge();
      return persistSession(data);
    },
    [clearTwoFactorChallenge, persistSession, twoFactorChallenge]
  );

  const setupTwoFactor = useCallback(async () => {
    const { data } = await authApi.setup2fa();
    return data;
  }, []);

  const enableTwoFactor = useCallback(async (code) => {
    const { data } = await authApi.enable2fa({ code });
    setSession((current) => {
      if (!current) return current;
      const next = {
        ...current,
        usuario: { ...current.usuario, twoFactorEnabled: true },
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    return data;
  }, []);

  const disableTwoFactor = useCallback(async (password) => {
    await authApi.disable2fa({ password });
    setSession((current) => {
      if (!current) return current;
      const usuario = { ...current.usuario, twoFactorEnabled: false };
      const next = { ...current, usuario, user: usuario };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    clearTwoFactorChallenge();
    setSession(null);
  }, [clearTwoFactorChallenge]);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [logout]);

  const value = useMemo(() => {
    const usuario = session?.usuario ?? session?.user ?? null;
    const rol = usuario?.rol ?? usuario?.role ?? null;

    return {
      session,
      token: session?.token ?? null,
      usuario,
      user: usuario,
      rol,
      role: rol,
      isAuthenticated: Boolean(session?.token),
      isAdmin: rol === 'ROLE_ADMIN',
      isUser: rol === 'ROLE_USER',
      twoFactorChallenge,
      requiresTwoFactor: Boolean(twoFactorChallenge?.challengeToken),
      login,
      register,
      logout,
      verifyTwoFactor,
      cancelTwoFactor: clearTwoFactorChallenge,
      setupTwoFactor,
      enableTwoFactor,
      disableTwoFactor,
    };
  }, [
    session,
    twoFactorChallenge,
    login,
    register,
    logout,
    verifyTwoFactor,
    clearTwoFactorChallenge,
    setupTwoFactor,
    enableTwoFactor,
    disableTwoFactor,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider');
  }

  return context;
}
