import { apiGet, apiRequest, downloadFile } from './client';

export type ImportEntity = 'customers' | 'suppliers' | 'products';

export interface ImportResult {
  entity: ImportEntity;
  total: number;
  created: number;
  updated: number;
  failed: number;
  errors: { row: number; message: string }[];
}

export const importExportApi = {
  entities: () => apiGet<ImportEntity[]>('/import-export/entities'),

  downloadTemplate: (entity: ImportEntity) =>
    downloadFile(`/import-export/${entity}/template`, `${entity}-template.csv`),

  exportEntity: (entity: ImportEntity) =>
    downloadFile(`/import-export/${entity}/export`, `${entity}-export.csv`),

  importEntity: (entity: ImportEntity, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return apiRequest<ImportResult>(`/import-export/${entity}/import`, { method: 'POST', body });
  },
};
