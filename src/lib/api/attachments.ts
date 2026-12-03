import { apiDelete, apiGet, apiRequest, downloadFile } from './client';

export interface Attachment {
  id: string;
  tenantId: string;
  entityType: string;
  entityId: string;
  fileName: string;
  mimeType: string;
  size: number;
  checksum?: string | null;
  uploadedById?: string | null;
  createdAt: string;
}

export interface AttachmentQuery {
  entityType?: string;
  entityId?: string;
  page?: number;
  limit?: number;
  search?: string;
}

export const attachmentsApi = {
  list: (query: AttachmentQuery) =>
    apiGet<Attachment[]>('/attachments', query as Record<string, string | number | boolean | undefined>),

  upload: (entityType: string, entityId: string, file: File) => {
    const body = new FormData();
    body.append('entityType', entityType);
    body.append('entityId', entityId);
    body.append('file', file);
    return apiRequest<Attachment>('/attachments', { method: 'POST', body });
  },

  remove: (id: string) => apiDelete<{ deleted: boolean }>(`/attachments/${id}`),

  download: (attachment: Attachment) =>
    downloadFile(`/attachments/${attachment.id}/download`, attachment.fileName),
};
