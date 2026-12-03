import { apiGet, apiPost, apiPatch, apiDelete } from './client';
import type { ListQuery } from './types';

export type StockMovementType =
  | 'RECEIPT'
  | 'ISSUE'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'ADJUSTMENT'
  | 'PRODUCTION_IN'
  | 'PRODUCTION_OUT'
  | 'RETURN_IN'
  | 'RETURN_OUT';

export interface Warehouse {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  address: Record<string, unknown> | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WarehouseInput {
  code: string;
  name: string;
  isActive?: boolean;
}

export interface StockItem {
  id: string;
  tenantId: string;
  productId: string;
  product: { id: string; sku: string; name: string; reorderLevel: number };
  warehouseId: string;
  warehouse: { id: string; code: string; name: string };
  quantity: string;
  reserved: string;
  avgCost: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  tenantId: string;
  productId: string;
  product: { id: string; sku: string; name: string };
  warehouseId: string;
  warehouse: { id: string; code: string; name: string };
  type: StockMovementType;
  quantity: string;
  unitCost: string;
  referenceType: string | null;
  referenceId: string | null;
  reference: string | null;
  note: string | null;
  occurredAt: string;
  createdById: string | null;
  createdAt: string;
}

export interface StockSummaryRow {
  productId: string;
  sku: string | null;
  name: string | null;
  totalQuantity: number;
}

export interface InventoryAdjustment {
  id: string;
  tenantId: string;
  productId: string;
  product: { id: string; sku: string; name: string };
  warehouseId: string;
  warehouse: { id: string; code: string; name: string };
  quantity: string;
  reason: string;
  note: string | null;
  createdById: string | null;
  createdAt: string;
}

export interface AdjustmentInput {
  productId: string;
  warehouseId: string;
  quantity: number;
  reason: string;
  note?: string;
}

export interface DeleteResult {
  deleted: true;
  id: string;
}

// ------------------------------------------------------------------ Warehouses

export function listWarehouses(query?: ListQuery) {
  return apiGet<Warehouse[]>('/warehouses', query);
}

export function getWarehouse(id: string) {
  return apiGet<Warehouse>(`/warehouses/${id}`);
}

export function createWarehouse(input: WarehouseInput) {
  return apiPost<Warehouse>('/warehouses', input);
}

export function updateWarehouse(id: string, input: Partial<WarehouseInput>) {
  return apiPatch<Warehouse>(`/warehouses/${id}`, input);
}

export function deleteWarehouse(id: string) {
  return apiDelete<DeleteResult>(`/warehouses/${id}`);
}

// ------------------------------------------------------------------ Stock

export function listStock(query?: ListQuery) {
  return apiGet<StockItem[]>('/stock', query);
}

export function listStockMovements(query?: ListQuery) {
  return apiGet<StockMovement[]>('/stock/movements', query);
}

export function stockSummary() {
  return apiGet<StockSummaryRow[]>('/stock/summary');
}

export function listAdjustments(query?: ListQuery) {
  return apiGet<InventoryAdjustment[]>('/inventory-adjustments', query);
}

export function createAdjustment(input: AdjustmentInput) {
  return apiPost<InventoryAdjustment>('/inventory-adjustments', input);
}
