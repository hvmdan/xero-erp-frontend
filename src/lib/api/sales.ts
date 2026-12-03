import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { ListQuery } from './types';

export type OrderStatus =
  | 'DRAFT'
  | 'CONFIRMED'
  | 'PARTIALLY_FULFILLED'
  | 'FULFILLED'
  | 'INVOICED'
  | 'CANCELLED'
  | 'CLOSED';

export type DocumentStatus = 'DRAFT' | 'POSTED' | 'CANCELLED';

export type InvoiceStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'OVERDUE'
  | 'CANCELLED'
  | 'VOID';

export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'CARD' | 'CHEQUE' | 'OTHER';

// ------------------------------------------------------------------ Sales orders

export interface SalesOrder {
  id: string;
  tenantId: string;
  number: string;
  customerId: string;
  customer: { id: string; name: string } | null;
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

export interface SalesOrderLine {
  id: string;
  productId: string;
  description: string | null;
  quantity: string;
  deliveredQty: string;
  unitPrice: string;
  taxRate: string;
  discount: string;
  lineTotal: string;
  position: number;
  product?: { id: string; sku: string; name: string } | null;
}

export interface SalesOrderDetail extends SalesOrder {
  lines: SalesOrderLine[];
}

export interface SalesOrderLineInput {
  productId: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
  discount?: number;
}

export interface CreateSalesOrderInput {
  customerId: string;
  orderDate?: string;
  expectedDate?: string;
  currency?: string;
  notes?: string;
  lines: SalesOrderLineInput[];
}

// ------------------------------------------------------------------ Deliveries

export interface Delivery {
  id: string;
  tenantId: string;
  number: string;
  orderId: string | null;
  customerId: string;
  customer: { id: string; name: string } | null;
  status: DocumentStatus;
  deliveryDate: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { lines: number };
}

export interface DeliveryLine {
  id: string;
  productId: string;
  quantity: string;
  position: number;
  product?: { id: string; sku: string; name: string } | null;
}

export interface DeliveryDetail extends Delivery {
  order?: { id: string; number: string; status: string } | null;
  lines: DeliveryLine[];
}

export interface DeliveryLineInput {
  productId: string;
  quantity: number;
  orderLineId?: string;
}

export interface CreateDeliveryInput {
  customerId: string;
  orderId?: string;
  deliveryDate?: string;
  notes?: string;
  lines: DeliveryLineInput[];
}

// ------------------------------------------------------------------ Sales invoices

export interface SalesInvoice {
  id: string;
  tenantId: string;
  number: string;
  customerId: string;
  customer: { id: string; name: string } | null;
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

export interface SalesInvoiceLine {
  id: string;
  productId: string | null;
  description: string;
  quantity: string;
  unitPrice: string;
  taxRate: string;
  lineTotal: string;
  position: number;
  product?: { id: string; sku: string; name: string } | null;
}

export interface SalesInvoiceDetail extends SalesInvoice {
  lines: SalesInvoiceLine[];
}

export interface SalesInvoiceLineInput {
  productId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number;
}

export interface CreateSalesInvoiceInput {
  customerId: string;
  orderId?: string;
  deliveryId?: string;
  issueDate?: string;
  dueDate: string;
  currency?: string;
  notes?: string;
  lines: SalesInvoiceLineInput[];
}

// ------------------------------------------------------------------ Customer payments

export interface CustomerPayment {
  id: string;
  tenantId: string;
  number: string;
  customerId: string;
  customer: { id: string; name: string } | null;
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

export interface CreateCustomerPaymentInput {
  customerId: string;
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

// ------------------------------------------------------------------ Sales order api

export function listSalesOrders(query?: ListQuery) {
  return apiGet<SalesOrder[]>('/sales-orders', query);
}

export function getSalesOrder(id: string) {
  return apiGet<SalesOrderDetail>(`/sales-orders/${id}`);
}

export function createSalesOrder(input: CreateSalesOrderInput) {
  return apiPost<SalesOrderDetail>('/sales-orders', input);
}

export function updateSalesOrder(id: string, input: Partial<CreateSalesOrderInput>) {
  return apiPatch<SalesOrderDetail>(`/sales-orders/${id}`, input);
}

export function confirmSalesOrder(id: string) {
  return apiPost<SalesOrder>(`/sales-orders/${id}/confirm`);
}

export function cancelSalesOrder(id: string) {
  return apiPost<SalesOrder>(`/sales-orders/${id}/cancel`);
}

export function deleteSalesOrder(id: string) {
  return apiDelete<DeleteResult>(`/sales-orders/${id}`);
}

// ------------------------------------------------------------------ Deliveries api

export function listDeliveries(query?: ListQuery) {
  return apiGet<Delivery[]>('/deliveries', query);
}

export function getDelivery(id: string) {
  return apiGet<DeliveryDetail>(`/deliveries/${id}`);
}

export function createDelivery(input: CreateDeliveryInput) {
  return apiPost<DeliveryDetail>('/deliveries', input);
}

export function postDelivery(id: string, warehouseId: string) {
  return apiPost<DeliveryDetail>(`/deliveries/${id}/post`, { warehouseId });
}

// ------------------------------------------------------------------ Sales invoices api

export function listSalesInvoices(query?: ListQuery) {
  return apiGet<SalesInvoice[]>('/sales-invoices', query);
}

export function getSalesInvoice(id: string) {
  return apiGet<SalesInvoiceDetail>(`/sales-invoices/${id}`);
}

export function createSalesInvoice(input: CreateSalesInvoiceInput) {
  return apiPost<SalesInvoiceDetail>('/sales-invoices', input);
}

export function voidSalesInvoice(id: string) {
  return apiPost<SalesInvoice>(`/sales-invoices/${id}/void`);
}

// ------------------------------------------------------------------ Customer payments api

export function listCustomerPayments(query?: ListQuery) {
  return apiGet<CustomerPayment[]>('/customer-payments', query);
}

export function createCustomerPayment(input: CreateCustomerPaymentInput) {
  return apiPost<CustomerPayment>('/customer-payments', input);
}
