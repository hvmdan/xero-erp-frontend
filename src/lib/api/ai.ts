import { apiDelete, apiGet, apiPost } from './client';
import type { ListQuery } from './types';

export interface BusinessSnapshot {
  generatedAt: string;
  window: { currentFrom: string; previousFrom: string; to: string; days: number };
  revenue: { current: number; previous: number; changePct: number };
  salesOrders: { open: number };
  receivables: { outstanding: number; overdueCount: number; overdueAmount: number };
  payables: { outstanding: number };
  inventory: { lowStockCount: number; inventoryValue: number };
  topProducts: { name: string; quantity: number; revenue: number }[];
  topCustomers: { name: string; revenue: number }[];
  headcount: number;
}

export interface AiInsights {
  snapshot: BusinessSnapshot;
  insights: string[];
}

export interface AiMessage {
  id: string;
  role: string;
  content: string;
  meta?: unknown;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
  messages?: AiMessage[];
}

export interface CopilotReply {
  conversationId: string;
  provider: string;
  intent: string;
  content: string;
  message: AiMessage;
}

export interface ForecastPoint {
  period: string;
  value: number;
}

export interface DemandForecast {
  product: { id: string; sku: string; name: string } | null;
  method: string;
  confidence: 'low' | 'medium' | 'high';
  trend: 'up' | 'down' | 'flat';
  trendPct: number;
  averageMonthly: number;
  history: ForecastPoint[];
  forecast: ForecastPoint[];
}

export interface InventoryRecommendation {
  product: { id: string; sku: string; name: string };
  onHand: number;
  reorderLevel: number;
  monthlyVelocity: number;
  daysOfCover: number | null;
  recommendedOrder: number;
  urgency: 'critical' | 'warning' | 'healthy';
}

export const aiApi = {
  insights: () => apiGet<AiInsights>('/ai/insights'),
  chat: (input: { message: string; conversationId?: string }) => apiPost<CopilotReply>('/ai/chat', input),
  conversations: (query?: ListQuery) => apiGet<AiConversation[]>('/ai/conversations', query),
  conversation: (id: string) => apiGet<AiConversation>(`/ai/conversations/${id}`),
  deleteConversation: (id: string) =>
    apiDelete<{ deleted: boolean; id: string }>(`/ai/conversations/${id}`),
  forecastDemand: (query: { productId?: string; horizon?: number; history?: number }) =>
    apiGet<DemandForecast>('/ai/forecast/demand', query),
  forecastInventory: (query?: { includeAll?: boolean }) =>
    apiGet<InventoryRecommendation[]>('/ai/forecast/inventory', query),
};
