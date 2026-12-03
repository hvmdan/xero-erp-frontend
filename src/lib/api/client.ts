import { ApiError, type ApiFailure, type ApiResult, type ApiSuccess } from './types';

const BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3001/api/v1';

/**
 * Tokens are held in module memory only. They are never written to
 * localStorage/sessionStorage. A page reload therefore requires signing in
 * again; persistent sessions would require an httpOnly-cookie BFF.
 */
let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export interface RequestOptions extends RequestInit {
  json?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  skipAuth?: boolean;
}

export function setTokens(access: string, refresh: string): void {
  accessToken = access;
  refreshToken = refresh;
}

export function clearTokens(): void {
  accessToken = null;
  refreshToken = null;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function getRefreshToken(): string | null {
  return refreshToken;
}

/** Base URL of the API, used to build streaming (SSE) endpoints. */
export function getApiBaseUrl(): string {
  return BASE_URL;
}

export function onUnauthorized(handler: () => void): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

function buildQuery(query?: RequestOptions['query']): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

async function refreshAccess(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const token = refreshToken;
    if (!token) return false;
    try {
      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: token }),
      });
      const payload = (await response.json()) as ApiSuccess<{
        accessToken: string;
        refreshToken: string;
      }>;
      if (!response.ok || !payload.success) return false;
      setTokens(payload.data.accessToken, payload.data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function request<T>(path: string, options: RequestOptions, canRetry: boolean): Promise<ApiResult<T>> {
  const headers = new Headers(options.headers);
  if (options.json !== undefined) headers.set('Content-Type', 'application/json');
  if (accessToken && !options.skipAuth) headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(`${BASE_URL}${path}${buildQuery(options.query)}`, {
    ...options,
    headers,
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
  });

  let payload: ApiSuccess<T> | ApiFailure;
  try {
    payload = (await response.json()) as ApiSuccess<T> | ApiFailure;
  } catch {
    throw new ApiError({
      success: false,
      statusCode: response.status,
      message: 'The server returned an invalid response.',
      error: 'ParseError',
      path,
      timestamp: new Date().toISOString(),
    });
  }

  if (!response.ok || payload.success === false) {
    const failure = payload as ApiFailure;
    if (response.status === 401 && !options.skipAuth && canRetry && refreshToken) {
      const refreshed = await refreshAccess();
      if (refreshed) return request<T>(path, options, false);
      clearTokens();
      unauthorizedHandler?.();
    }
    throw new ApiError(failure);
  }

  const success = payload as ApiSuccess<T>;
  return { data: success.data, meta: success.meta };
}

export function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  return request<T>(path, options, true);
}

export function apiGet<T>(path: string, query?: RequestOptions['query']): Promise<ApiResult<T>> {
  return apiRequest<T>(path, { method: 'GET', query });
}

export function apiPost<T>(path: string, json?: unknown): Promise<ApiResult<T>> {
  return apiRequest<T>(path, { method: 'POST', json });
}

export function apiPatch<T>(path: string, json?: unknown): Promise<ApiResult<T>> {
  return apiRequest<T>(path, { method: 'PATCH', json });
}

export function apiPut<T>(path: string, json?: unknown): Promise<ApiResult<T>> {
  return apiRequest<T>(path, { method: 'PUT', json });
}

export function apiDelete<T>(path: string): Promise<ApiResult<T>> {
  return apiRequest<T>(path, { method: 'DELETE' });
}

/** Authenticated binary fetch for previews. */
export async function apiBlob(path: string): Promise<Blob> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  });
  if (!response.ok) {
    throw new ApiError({
      success: false,
      statusCode: response.status,
      message: 'The file could not be loaded.',
      error: 'FileError',
      path,
      timestamp: new Date().toISOString(),
    });
  }
  return response.blob();
}

/** Authenticated binary download for backend-generated exports. */
export async function downloadFile(path: string, filename: string): Promise<void> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  });
  if (!response.ok) {
    let message = 'Download failed.';
    try {
      const body = (await response.json()) as ApiFailure;
      message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    } catch {
      // Non-JSON error body; keep the generic message.
    }
    throw new ApiError({
      success: false,
      statusCode: response.status,
      message,
      error: 'DownloadError',
      path,
      timestamp: new Date().toISOString(),
    });
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function toMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return Array.isArray(error.message) ? error.message.join(', ') : error.message;
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}
