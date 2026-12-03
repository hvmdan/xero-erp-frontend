import { apiGet, apiPatch, apiPost, apiRequest, getRefreshToken } from './client';
import type {
  ApiResult,
  AuthResult,
  AuthUser,
  LoginResult,
  TwoFactorSetup,
  TwoFactorStatus,
} from './types';

export interface LoginPayload {
  email: string;
  password: string;
  tenantSlug?: string;
  totpCode?: string;
  recoveryCode?: string;
}

export interface RegisterPayload {
  tenantName: string;
  tenantSlug?: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    apiRequest<LoginResult>('/auth/login', { method: 'POST', json: payload, skipAuth: true }),

  verifyTwoFactor: (challengeToken: string, code: string) =>
    apiRequest<AuthResult>('/auth/2fa/verify', {
      method: 'POST',
      json: { challengeToken, code },
      skipAuth: true,
    }),

  twoFactorStatus: () => apiGet<TwoFactorStatus>('/auth/2fa/status'),

  setupTwoFactor: () => apiPost<TwoFactorSetup>('/auth/2fa/setup'),

  enableTwoFactor: (code: string) =>
    apiPost<{ enabled: boolean; recoveryCodes: string[] }>('/auth/2fa/enable', { code }),

  disableTwoFactor: (code: string) =>
    apiPost<{ enabled: boolean }>('/auth/2fa/disable', { code }),

  register: (payload: RegisterPayload) =>
    apiRequest<AuthResult>('/auth/register', { method: 'POST', json: payload, skipAuth: true }),

  profile: () => apiGet<AuthUser>('/auth/profile'),

  logout: () =>
    apiPost<{ loggedOut: true }>('/auth/logout', {
      refreshToken: getRefreshToken() ?? undefined,
    }),

  logoutAll: () => apiPost<{ revoked: number }>('/auth/logout-all'),

  verifyEmail: (token: string) => apiPost<{ verified: true }>('/auth/verify-email', { token }),

  resendVerification: () => apiPost<{ sent: true }>('/auth/resend-verification'),

  forgotPassword: (email: string, tenantSlug?: string) =>
    apiPost<{ message: string }>('/auth/forgot-password', { email, tenantSlug }),

  resetPassword: (token: string, newPassword: string) =>
    apiPost<{ reset: true }>('/auth/reset-password', { token, newPassword }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiPatch<{ changed: true }>('/auth/password', { currentPassword, newPassword }),
};

export type AuthResponse = ApiResult<AuthResult>;
