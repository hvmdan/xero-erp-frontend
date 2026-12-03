import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { ListQuery } from './types';
import type { Money } from './finance';

export interface ProductRef {
  id: string;
  name: string;
  sku: string;
}

export interface BomComponent {
  id: string;
  componentProductId: string;
  quantity: Money;
  scrapPercent: Money;
  product: ProductRef;
}

export interface Bom {
  id: string;
  productId: string;
  name: string;
  version: string;
  quantity: Money;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  product: ProductRef;
  components: BomComponent[];
}

export interface BomComponentInput {
  componentProductId: string;
  quantity: number;
  scrapPercent?: number;
}

export interface BomInput {
  productId: string;
  name: string;
  version?: string;
  quantity?: number;
  notes?: string;
  isActive?: boolean;
  components: BomComponentInput[];
}

export interface BomQuery extends ListQuery {
  productId?: string;
  isActive?: boolean;
}

export type WorkOrderStatus = 'DRAFT' | 'RELEASED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface WorkOrder {
  id: string;
  number: string;
  productId: string;
  bomId: string | null;
  quantity: Money;
  producedQty: Money;
  status: WorkOrderStatus;
  warehouseId: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  completedAt: string | null;
  notes: string | null;
  createdAt: string;
  product: ProductRef;
  bom?: { id: string; name: string; version: string } | null;
}

export interface WorkOrderInput {
  productId: string;
  bomId?: string | null;
  quantity: number;
  warehouseId?: string | null;
  scheduledStart?: string;
  scheduledEnd?: string;
  notes?: string;
}

export interface WorkOrderQuery extends ListQuery {
  status?: WorkOrderStatus;
  productId?: string;
}

export const bomsApi = {
  list: (query?: BomQuery) => apiGet<Bom[]>('/boms', query),
  get: (id: string) => apiGet<Bom>(`/boms/${id}`),
  create: (input: BomInput) => apiPost<Bom>('/boms', input),
  update: (id: string, input: Partial<BomInput>) => apiPatch<Bom>(`/boms/${id}`, input),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/boms/${id}`),
};

export const workOrdersApi = {
  list: (query?: WorkOrderQuery) => apiGet<WorkOrder[]>('/work-orders', query),
  get: (id: string) => apiGet<WorkOrder>(`/work-orders/${id}`),
  create: (input: WorkOrderInput) => apiPost<WorkOrder>('/work-orders', input),
  release: (id: string) => apiPost<WorkOrder>(`/work-orders/${id}/release`),
  start: (id: string) => apiPost<WorkOrder>(`/work-orders/${id}/start`),
  complete: (id: string, producedQty?: number) =>
    apiPost<WorkOrder>(`/work-orders/${id}/complete`, { producedQty }),
  cancel: (id: string) => apiPost<WorkOrder>(`/work-orders/${id}/cancel`),
};
