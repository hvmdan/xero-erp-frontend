import { apiGet } from './client';
import type { Money } from './finance';

export interface ReportRange {
  from?: string;
  to?: string;
  limit?: number;
}

export interface DailyPoint {
  date: string;
  value: number;
}

export interface SalesReport {
  totals: { count: number; subtotal: number; tax: number; total: number };
  series: DailyPoint[];
}

export interface PurchasesReport {
  totals: { count: number; total: number };
  series: DailyPoint[];
}

export interface TopProductRow {
  product: { id: string; sku: string; name: string } | null;
  quantity: number;
  revenue: number;
}

export interface InventoryValuationRow {
  product: { id: string; sku: string; name: string; costPrice: Money };
  warehouse: { id: string; code: string; name: string };
  quantity: number;
  unitCost: number;
  value: number;
}

export interface InventoryValuation {
  totalValue: number;
  items: InventoryValuationRow[];
}

export interface LowStockRow {
  product: { id: string; sku: string; name: string; reorderLevel: Money };
  onHand: number;
  reorderLevel: Money;
}

export interface ProfitAndLossRow {
  accountId: string;
  code: string;
  name: string;
  type: string;
  amount: number;
}

export interface ProfitAndLoss {
  revenue: number;
  expenses: number;
  netIncome: number;
  accounts: ProfitAndLossRow[];
}

const toQuery = (
  range?: ReportRange,
): Record<string, string | number | boolean | undefined> | undefined =>
  range ? { from: range.from, to: range.to, limit: range.limit } : undefined;

export const reportsApi = {
  sales: (range?: ReportRange) => apiGet<SalesReport>('/reports/sales', toQuery(range)),
  purchases: (range?: ReportRange) => apiGet<PurchasesReport>('/reports/purchases', toQuery(range)),
  topProducts: (range?: ReportRange) => apiGet<TopProductRow[]>('/reports/top-products', toQuery(range)),
  inventoryValuation: () => apiGet<InventoryValuation>('/reports/inventory-valuation'),
  lowStock: () => apiGet<LowStockRow[]>('/reports/low-stock'),
  profitAndLoss: (range?: ReportRange) => apiGet<ProfitAndLoss>('/reports/profit-and-loss', toQuery(range)),
};
