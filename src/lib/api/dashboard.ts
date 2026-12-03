import { apiGet } from './client';

export interface DashboardCounts {
  customers: number;
  suppliers: number;
  products: number;
  employees: number;
  openSalesOrders: number;
  openPurchaseOrders: number;
  lowStock: number;
}

export interface DashboardFinance {
  receivables: number;
  payables: number;
}

export interface MonthlySalesPoint {
  month: string;
  total: number;
}

export interface RecentSalesOrder {
  id: string;
  number: string;
  status: string;
  total?: number | null;
  currency?: string | null;
  createdAt?: string | null;
  customer?: { id: string; name: string } | null;
}

export interface RecentDelivery {
  id: string;
  number: string;
  status: string;
  createdAt?: string | null;
  customer?: { id: string; name: string } | null;
}

export interface DashboardSummary {
  counts: DashboardCounts;
  finance: DashboardFinance;
  monthlySales: MonthlySalesPoint[];
  recentSalesOrders: RecentSalesOrder[];
  recentDeliveries: RecentDelivery[];
}

export function getDashboardSummary() {
  return apiGet<DashboardSummary>('/dashboard/summary');
}
