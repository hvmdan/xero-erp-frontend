import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { ListQuery } from './types';
import type { DocumentStatus, InvoiceStatus, OrderStatus, PaymentMethod } from './sales';

export type {
  DocumentStatus,
  InvoiceStatus,
  OrderStatus,
  PaymentMethod,
} from './sales';

// ------------------------------------------------------------------ Purchase orders

export interface PurchaseOrder {
  id: string;
  tenantId: string;
  number: string;
  supplierId: string;
  supplier: { id: string; name: string } | null;
  status: OrderStatus;
  orderDate: string;
  expectedDate: string | null;
  currency: string;
  subtotal: string;
  taxTotal: string;
  total: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { lines: number };
}

export interface PurchaseOrderLine {
  id: string;
  productId: string;
  description: string | null;
  quantity: string;
  receivedQty: string;
  unitCost: string;
  taxRate: string;
  lineTotal: string;
  position: number;
  product?: { id: string; sku: string; name: string } | null;
}

export interface PurchaseOrderDetail extends PurchaseOrder {
  lines: PurchaseOrderLine[];
}

export interface PurchaseOrderLineInput {
  productId: string;
  description?: string;
  quantity: number;
  unitCost: number;
  taxRate?: number;
}

export interface CreatePurchaseOrderInput {
  supplierId: string;
  orderDate?: string;
  expectedDate?: string;
  currency?: string;
  notes?: string;
  lines: PurchaseOrderLineInput[];
}

// ------------------------------------------------------------------ Goods receipts

export interface GoodsReceipt {
  id: string;
  tenantId: string;
  number: string;
  orderId: string | null;
  supplierId: string;
  supplier: { id: string; name: string } | null;
  warehouseId: string | null;
  status: DocumentStatus;
  receivedAt: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { lines: number };
}

export interface GoodsReceiptLine {
  id: string;
  productId: string;
  quantity: string;
  unitCost: string;
  position: number;
  product?: { id: string; sku: string; name: string } | null;
}

export interface GoodsReceiptDetail extends GoodsReceipt {
  order?: { id: string; number: string; status: string } | null;
  lines: GoodsReceiptLine[];
}

export interface GoodsReceiptLineInput {
  productId: string;
  quantity: number;
  unitCost: number;
  orderLineId?: string;
}

export interface CreateGoodsReceiptInput {
  supplierId: string;
  orderId?: string;
  warehouseId: string;
  receivedAt?: string;
  notes?: string;
  lines: GoodsReceiptLineInput[];
}

// ------------------------------------------------------------------ Purchase invoices

export interface PurchaseInvoice {
  id: string;
  tenantId: string;
  number: string;
  supplierId: string;
  supplier: { id: string; name: string } | null;
  orderId: string | null;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  currency: string;
  subtotal: string;
  taxTotal: string;
  total: string;
  amountPaid: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { lines: number };
}

export interface PurchaseInvoiceLine {
  id: string;
  productId: string | null;
  description: string;
  quantity: string;
  unitCost: string;
  taxRate: string;
  lineTotal: string;
  position: number;
  product?: { id: string; sku: string; name: string } | null;
}

export interface PurchaseInvoiceDetail extends PurchaseInvoice {
  lines: PurchaseInvoiceLine[];
}

export interface PurchaseInvoiceLineInput {
  productId?: string;
  description: string;
  quantity: number;
  unitCost: number;
  taxRate?: number;
}

export interface CreatePurchaseInvoiceInput {
  supplierId: string;
  orderId?: string;
  issueDate?: string;
  dueDate: string;
  currency?: string;
  notes?: string;
  lines: PurchaseInvoiceLineInput[];
}

// ------------------------------------------------------------------ Supplier payments

export interface SupplierPayment {
  id: string;
  tenantId: string;
  number: string;
  supplierId: string;
  supplier: { id: string; name: string } | null;
  invoiceId: string | null;
  invoice: { id: string; number: string; status: string } | null;
  amount: string;
  method: PaymentMethod;
  reference: string | null;
  paidAt: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupplierPaymentInput {
  supplierId: string;
  invoiceId?: string;
  amount: number;
  method?: PaymentMethod;
  reference?: string;
  paidAt?: string;
  notes?: string;
}

export interface DeleteResult {
  deleted: true;
  id: string;
}

// ------------------------------------------------------------------ Purchase order api

export function listPurchaseOrders(query?: ListQuery) {
  return apiGet<PurchaseOrder[]>('/purchase-orders', query);
}

export function getPurchaseOrder(id: string) {
  return apiGet<PurchaseOrderDetail>(`/purchase-orders/${id}`);
}

export function createPurchaseOrder(input: CreatePurchaseOrderInput) {
  return apiPost<PurchaseOrderDetail>('/purchase-orders', input);
}

export function updatePurchaseOrder(id: string, input: Partial<CreatePurchaseOrderInput>) {
  return apiPatch<PurchaseOrderDetail>(`/purchase-orders/${id}`, input);
}

export function confirmPurchaseOrder(id: string) {
  return apiPost<PurchaseOrder>(`/purchase-orders/${id}/confirm`);
}

export function cancelPurchaseOrder(id: string) {
  return apiPost<PurchaseOrder>(`/purchase-orders/${id}/cancel`);
}

export function deletePurchaseOrder(id: string) {
  return apiDelete<DeleteResult>(`/purchase-orders/${id}`);
}

// ------------------------------------------------------------------ Goods receipts api

export function listGoodsReceipts(query?: ListQuery) {
  return apiGet<GoodsReceipt[]>('/goods-receipts', query);
}

export function getGoodsReceipt(id: string) {
  return apiGet<GoodsReceiptDetail>(`/goods-receipts/${id}`);
}

export function createGoodsReceipt(input: CreateGoodsReceiptInput) {
  return apiPost<GoodsReceiptDetail>('/goods-receipts', input);
}

export function postGoodsReceipt(id: string) {
  return apiPost<GoodsReceiptDetail>(`/goods-receipts/${id}/post`);
}

// ------------------------------------------------------------------ Purchase invoices api

export function listPurchaseInvoices(query?: ListQuery) {
  return apiGet<PurchaseInvoice[]>('/purchase-invoices', query);
}

export function getPurchaseInvoice(id: string) {
  return apiGet<PurchaseInvoiceDetail>(`/purchase-invoices/${id}`);
}

export function createPurchaseInvoice(input: CreatePurchaseInvoiceInput) {
  return apiPost<PurchaseInvoiceDetail>('/purchase-invoices', input);
}

export function voidPurchaseInvoice(id: string) {
  return apiPost<PurchaseInvoice>(`/purchase-invoices/${id}/void`);
}

// ------------------------------------------------------------------ Supplier payments api

export function listSupplierPayments(query?: ListQuery) {
  return apiGet<SupplierPayment[]>('/supplier-payments', query);
}

export function createSupplierPayment(input: CreateSupplierPaymentInput) {
  return apiPost<SupplierPayment>('/supplier-payments', input);
}
