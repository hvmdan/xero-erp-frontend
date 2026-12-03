import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi, type LoginPayload, type RegisterPayload } from '@/lib/api/auth';
import { clearTokens, getAccessToken, onUnauthorized, setTokens } from '@/lib/api/client';
import { isTwoFactorChallenge, type AuthResult, type AuthUser, type LoginResult } from '@/lib/api/types';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  login: (payload: LoginPayload) => Promise<LoginResult>;
  completeTwoFactor: (challengeToken: string, code: string) => Promise<AuthResult>;
  register: (payload: RegisterPayload) => Promise<AuthResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  const refreshUser = useCallback(async () => {
    const response = await authApi.profile();
    setUser(response.data);
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onUnauthorized(() => {
      setUser(null);
      setStatus('unauthenticated');
    });
    if (!getAccessToken()) {
      setStatus('unauthenticated');
    } else {
      void authApi
        .profile()
        .then((response) => {
          if (!active) return;
          setUser(response.data);
          setStatus('authenticated');
        })
        .catch(() => {
          clearTokens();
          if (active) setStatus('unauthenticated');
        });
    }
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const establishSession = useCallback(async (access: string, refresh: string) => {
    setTokens(access, refresh);
    try {
      await refreshUser();
      setStatus('authenticated');
    } catch (error) {
      clearTokens();
      setStatus('unauthenticated');
      throw error;
    }
  }, [refreshUser]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await authApi.login(payload);
      const result = response.data;
      if (isTwoFactorChallenge(result)) return result;
      await establishSession(result.accessToken, result.refreshToken);
      return result;
    },
    [establishSession],
  );

  const completeTwoFactor = useCallback(
    async (challengeToken: string, code: string) => {
      const response = await authApi.verifyTwoFactor(challengeToken, code);
      await establishSession(response.data.accessToken, response.data.refreshToken);
      return response.data;
    },
    [establishSession],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await authApi.register(payload);
      await establishSession(response.data.accessToken, response.data.refreshToken);
      return response.data;
    },
    [establishSession],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearTokens();
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const hasRole = useCallback(
    (role: string) => Boolean(user?.roles.some((item) => item === role)),
    [user],
  );

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) return false;
      if (user.roles.some((role) => ADMIN_ROLES.includes(role))) return true;
      const granted = user.permissions ?? [];
      return (
        granted.includes('*') ||
        granted.includes('*:*') ||
        granted.includes(permission) ||
        granted.includes(`${permission.split(':')[0]}:*`)
      );
    },
    [user],
  );

  const value = useMemo(
    () => ({
      status,
      user,
      login,
      completeTwoFactor,
      register,
      logout,
      refreshUser,
      hasPermission,
      hasRole,
    }),
    [status, user, login, completeTwoFactor, register, logout, refreshUser, hasPermission, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
