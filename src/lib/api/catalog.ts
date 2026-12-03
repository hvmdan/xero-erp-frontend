import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { ListQuery } from './types';

export type ProductType = 'GOODS' | 'SERVICE';
export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'DISCONTINUED';

export interface ProductCategory {
  id: string;
  tenantId: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { children: number; products: number };
}

export interface UnitOfMeasure {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  _count?: { products: number };
}

export interface Product {
  id: string;
  tenantId: string;
  sku: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  category?: { id: string; name: string } | null;
  uomId: string | null;
  uom?: { id: string; name: string; code: string } | null;
  type: ProductType;
  status: ProductStatus;
  costPrice: string;
  salePrice: string;
  taxRate: string;
  reorderLevel: number;
  trackInventory: boolean;
  barcode: string | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInput {
  name: string;
  parentId?: string;
}

export interface UnitInput {
  name: string;
  code: string;
}

export interface ProductInput {
  sku: string;
  name: string;
  description?: string;
  categoryId?: string;
  uomId?: string;
  type?: ProductType;
  status?: ProductStatus;
  costPrice?: number;
  salePrice?: number;
  taxRate?: number;
  reorderLevel?: number;
  trackInventory?: boolean;
  barcode?: string;
  imageUrl?: string;
}

export interface DeleteResult {
  deleted: true;
  id: string;
}

// ------------------------------------------------------------------ Products

export function listProducts(query?: ListQuery) {
  return apiGet<Product[]>('/products', query);
}

export function getProduct(id: string) {
  return apiGet<Product>(`/products/${id}`);
}

export function createProduct(input: ProductInput) {
  return apiPost<Product>('/products', input);
}

export function updateProduct(id: string, input: Partial<ProductInput>) {
  return apiPatch<Product>(`/products/${id}`, input);
}

export function deleteProduct(id: string) {
  return apiDelete<DeleteResult>(`/products/${id}`);
}

// ------------------------------------------------------------------ Categories

export function listCategories(query?: ListQuery) {
  return apiGet<ProductCategory[]>('/categories', query);
}

export function getCategory(id: string) {
  return apiGet<ProductCategory>(`/categories/${id}`);
}

export function createCategory(input: CategoryInput) {
  return apiPost<ProductCategory>('/categories', input);
}

export function updateCategory(id: string, input: Partial<CategoryInput>) {
  return apiPatch<ProductCategory>(`/categories/${id}`, input);
}

export function deleteCategory(id: string) {
  return apiDelete<DeleteResult>(`/categories/${id}`);
}

// ------------------------------------------------------------------ Units

export function listUnits(query?: ListQuery) {
  return apiGet<UnitOfMeasure[]>('/units', query);
}

export function getUnit(id: string) {
  return apiGet<UnitOfMeasure>(`/units/${id}`);
}

export function createUnit(input: UnitInput) {
  return apiPost<UnitOfMeasure>('/units', input);
}

export function updateUnit(id: string, input: Partial<UnitInput>) {
  return apiPatch<UnitOfMeasure>(`/units/${id}`, input);
}

export function deleteUnit(id: string) {
  return apiDelete<DeleteResult>(`/units/${id}`);
}
