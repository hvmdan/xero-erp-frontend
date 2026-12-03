import { apiDelete, apiGet, apiPatch, apiPost } from './client';

export interface WebhookEndpoint {
  id: string;
  url: string;
  description?: string | null;
  events: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deliveryCount?: number;
}

export interface WebhookEndpointWithSecret extends WebhookEndpoint {
  secret: string;
}

export type WebhookDeliveryStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface WebhookDelivery {
  id: string;
  event: string;
  status: WebhookDeliveryStatus;
  responseCode?: number | null;
  error?: string | null;
  attempts: number;
  durationMs?: number | null;
  deliveredAt?: string | null;
  createdAt: string;
  endpoint?: { id: string; url: string };
}

export interface WebhookEventInfo {
  name: string;
  description: string;
}

export interface WebhookEndpointInput {
  url: string;
  description?: string;
  events: string[];
  isActive?: boolean;
}

export interface WebhookEndpointQuery {
  page?: number;
  limit?: number;
  isActive?: 'true' | 'false';
}

export interface WebhookDeliveryQuery {
  page?: number;
  limit?: number;
  endpointId?: string;
  status?: WebhookDeliveryStatus;
}

export const webhooksApi = {
  events: () => apiGet<WebhookEventInfo[]>('/webhooks/events'),

  list: (query?: WebhookEndpointQuery) =>
    apiGet<WebhookEndpoint[]>('/webhooks', query as Record<string, string | number | boolean | undefined>),

  create: (payload: WebhookEndpointInput) => apiPost<WebhookEndpointWithSecret>('/webhooks', payload),

  update: (id: string, payload: Partial<WebhookEndpointInput>) =>
    apiPatch<WebhookEndpoint>(`/webhooks/${id}`, payload),

  remove: (id: string) => apiDelete<{ deleted: boolean }>(`/webhooks/${id}`),

  rotate: (id: string) => apiPost<{ id: string; secret: string }>(`/webhooks/${id}/rotate`),

  test: (id: string) => apiPost<{ deliveryId: string; queued: boolean }>(`/webhooks/${id}/test`, {}),

  deliveries: (query?: WebhookDeliveryQuery) =>
    apiGet<WebhookDelivery[]>(
      '/webhooks/deliveries',
      query as Record<string, string | number | boolean | undefined>,
    ),
};
