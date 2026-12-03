import { apiDelete, apiGet, apiPost } from './client';

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  revokedAt?: string | null;
  createdAt: string;
}

/** Returned only once, immediately after creation. */
export interface ApiKeyWithSecret extends ApiKey {
  key: string;
}

export interface CreateApiKeyInput {
  name: string;
  scopes?: string[];
  expiresAt?: string;
}

export const apiKeysApi = {
  list: () => apiGet<ApiKey[]>('/api-keys'),
  create: (payload: CreateApiKeyInput) => apiPost<ApiKeyWithSecret>('/api-keys', payload),
  revoke: (id: string) => apiPost<{ revoked: boolean }>(`/api-keys/${id}/revoke`),
  remove: (id: string) => apiDelete<{ deleted: boolean }>(`/api-keys/${id}`),
};
