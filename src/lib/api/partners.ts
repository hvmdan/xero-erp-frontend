import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { ListQuery } from './types';

export type PartnerStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
export type PartnerType = 'COMPANY' | 'INDIVIDUAL';

export interface Customer {
  id: string;
  tenantId: string;
  code: string | null;
  type: PartnerType;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  taxId: string | null;
  currency: string;
  creditLimit: string | null;
  status: PartnerStatus;
  address: Record<string, unknown> | null;
  notes: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  tenantId: string;
  code: string | null;
  type: PartnerType;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  taxId: string | null;
  currency: string;
  paymentTerms: number;
  status: PartnerStatus;
  address: Record<string, unknown> | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerInput {
  code?: string;
  type?: PartnerType;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  website?: string;
  taxId?: string;
  currency?: string;
  creditLimit?: number;
  status?: PartnerStatus;
  notes?: string;
  ownerId?: string;
}

export interface SupplierInput {
  code?: string;
  type?: PartnerType;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  website?: string;
  taxId?: string;
  currency?: string;
  paymentTerms?: number;
  status?: PartnerStatus;
  notes?: string;
}

export interface DeleteResult {
  deleted: true;
  id: string;
}

// ------------------------------------------------------------------ Customers

export function listCustomers(query?: ListQuery) {
  return apiGet<Customer[]>('/customers', query);
}

export function getCustomer(id: string) {
  return apiGet<Customer>(`/customers/${id}`);
}

export function createCustomer(input: CustomerInput) {
  return apiPost<Customer>('/customers', input);
}

export function updateCustomer(id: string, input: Partial<CustomerInput>) {
  return apiPatch<Customer>(`/customers/${id}`, input);
}

export function deleteCustomer(id: string) {
  return apiDelete<DeleteResult>(`/customers/${id}`);
}

// ------------------------------------------------------------------ Suppliers

export function listSuppliers(query?: ListQuery) {
  return apiGet<Supplier[]>('/suppliers', query);
}

export function getSupplier(id: string) {
  return apiGet<Supplier>(`/suppliers/${id}`);
}

export function createSupplier(input: SupplierInput) {
  return apiPost<Supplier>('/suppliers', input);
}

export function updateSupplier(id: string, input: Partial<SupplierInput>) {
  return apiPatch<Supplier>(`/suppliers/${id}`, input);
}

export function deleteSupplier(id: string) {
  return apiDelete<DeleteResult>(`/suppliers/${id}`);
}
