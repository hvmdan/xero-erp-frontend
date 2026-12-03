import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, PackageCheck, ShoppingCart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { EmptyState, Panel, PanelSkeleton } from './Panel';
import { cn, formatDate } from '@/lib/utils';
import type { RecentDelivery, RecentSalesOrder } from '@/lib/api/dashboard';

type Tab = 'orders' | 'deliveries';

function formatCurrency(value?: number | null, currency?: string | null): string {
  if (value == null) return '—';
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency ?? 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'destructive' | 'secondary'> = {
  DRAFT: 'secondary',
  PENDING: 'warning',
  CONFIRMED: 'default' as never,
  PROCESSING: 'warning',
  COMPLETED: 'success',
  DELIVERED: 'success',
  CANCELLED: 'destructive',
};

interface Props {
  salesOrders: RecentSalesOrder[];
  deliveries: RecentDelivery[];
  loading: boolean;
}

export function RecentActivity({ salesOrders, deliveries, loading }: Props) {
  const [tab, setTab] = useState<Tab>('orders');

  return (
    <Panel
      title="Recent activity"
      description="Latest sales orders and deliveries"
      className="lg:col-span-2"
      action={
        <Link
          to={tab === 'orders' ? '/sales-orders' : '/deliveries'}
          className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          View all <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <div className="mb-4 flex gap-1 rounded-lg bg-muted/60 p-1">
        {(['orders', 'deliveries'] as Tab[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'flex-1 rounded-md px-2 py-1.5 text-xs font-medium capitalize transition-colors',
              tab === key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {key === 'orders' ? 'Sales orders' : 'Deliveries'}
          </button>
        ))}
      </div>

      {loading ? (
        <PanelSkeleton rows={4} />
      ) : tab === 'orders' ? (
        salesOrders.length === 0 ? (
          <EmptyState message="No sales orders yet. New orders will appear here." />
        ) : (
          <ul className="space-y-4">
            {salesOrders.map((order) => (
              <li key={order.id} className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ShoppingCart className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {order.number ?? order.id}
                    {order.customer?.name ? ` · ${order.customer.name}` : ''}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {order.createdAt ? formatDate(order.createdAt) : 'No date recorded'}
                  </p>
                </div>
                <Badge variant={STATUS_VARIANT[order.status] ?? 'secondary'} className="shrink-0">
                  {order.status.toLowerCase()}
                </Badge>
                <span className="hidden shrink-0 text-sm font-medium tabular-nums sm:block">
                  {formatCurrency(order.total, order.currency)}
                </span>
              </li>
            ))}
          </ul>
        )
      ) : deliveries.length === 0 ? (
        <EmptyState message="No deliveries yet. Dispatched deliveries will appear here." />
      ) : (
        <ul className="space-y-4">
          {deliveries.map((delivery) => (
            <li key={delivery.id} className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                <PackageCheck className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {delivery.number ?? delivery.id}
                  {delivery.customer?.name ? ` · ${delivery.customer.name}` : ''}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {delivery.createdAt ? formatDate(delivery.createdAt) : 'No date recorded'}
                </p>
              </div>
              <Badge variant={STATUS_VARIANT[delivery.status] ?? 'secondary'} className="shrink-0">
                {delivery.status.toLowerCase()}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
