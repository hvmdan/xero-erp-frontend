import { apiDelete, apiGet, apiPost } from './client';

export type NotificationLevel = 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';

export interface AppNotification {
  id: string;
  tenantId: string;
  userId: string | null;
  level: NotificationLevel;
  type: string;
  title: string;
  body?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  link?: string | null;
  meta?: Record<string, unknown> | null;
  readAt?: string | null;
  createdAt: string;
}

export interface NotificationQuery {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  level?: NotificationLevel;
  type?: string;
}

export const notificationsApi = {
  list: (query?: NotificationQuery) =>
    apiGet<AppNotification[]>('/notifications', query as Record<string, string | number | boolean | undefined>),

  unreadCount: () => apiGet<{ unread: number }>('/notifications/unread-count'),

  markRead: (id: string) => apiPost<{ read: true }>(`/notifications/${id}/read`),

  markAllRead: () => apiPost<{ updated: number }>('/notifications/read-all'),

  remove: (id: string) => apiDelete<{ deleted: number }>(`/notifications/${id}`),
};
