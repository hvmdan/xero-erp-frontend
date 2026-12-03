import { useQuery } from '@tanstack/react-query';
import {
  Banknote,
  Boxes,
  Building2,
  CircleDollarSign,
  ClipboardList,
  Package,
  RefreshCw,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react';
import { getDashboardSummary } from '@/lib/api/dashboard';
import { toMessage } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/dashboard/StatCard';
import { ChartSkeleton, EmptyState, ErrorState, Panel } from '@/components/dashboard/Panel';
import { MonthlySalesChart } from '@/components/dashboard/DashboardCharts';
import { RecentActivity } from '@/components/dashboard/RecentActivity';
import { LottieOrb } from '@/components/fx/LottieOrb';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCompact(value: number): string {
  return new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function DashboardPage() {
  const summary = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: getDashboardSummary,
  });

  const data = summary.data?.data;
  const counts = data?.counts;
  const finance = data?.finance;
  const monthlySales = data?.monthlySales ?? [];

  const statCards = [
    {
      label: 'Customers',
      value: counts ? formatCompact(counts.customers) : '—',
      numeric: counts?.customers,
      format: formatCompact,
      icon: Building2,
      tone: 'indigo' as const,
    },
    {
      label: 'Suppliers',
      value: counts ? formatCompact(counts.suppliers) : '—',
      numeric: counts?.suppliers,
      format: formatCompact,
      icon: Truck,
      tone: 'cyan' as const,
    },
    {
      label: 'Products',
      value: counts ? formatCompact(counts.products) : '—',
      numeric: counts?.products,
      format: formatCompact,
      hint: counts ? `${counts.lowStock} low stock` : undefined,
      icon: Package,
      tone: 'primary' as const,
    },
    {
      label: 'Employees',
      value: counts ? formatCompact(counts.employees) : '—',
      numeric: counts?.employees,
      format: formatCompact,
      icon: Users,
      tone: 'emerald' as const,
    },
    {
      label: 'Open sales orders',
      value: counts ? formatCompact(counts.openSalesOrders) : '—',
      numeric: counts?.openSalesOrders,
      format: formatCompact,
      icon: ShoppingCart,
      tone: 'emerald' as const,
    },
    {
      label: 'Open purchase orders',
      value: counts ? formatCompact(counts.openPurchaseOrders) : '—',
      numeric: counts?.openPurchaseOrders,
      format: formatCompact,
      icon: ClipboardList,
      tone: 'amber' as const,
    },
    {
      label: 'Receivables',
      value: finance ? formatCurrency(finance.receivables) : '—',
      numeric: finance?.receivables,
      format: formatCurrency,
      hint: 'Outstanding from customers',
      icon: CircleDollarSign,
      tone: 'indigo' as const,
    },
    {
      label: 'Payables',
      value: finance ? formatCurrency(finance.payables) : '—',
      numeric: finance?.payables,
      format: formatCurrency,
      hint: 'Outstanding to suppliers',
      icon: Banknote,
      tone: 'amber' as const,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="glass animate-fade-up relative overflow-hidden rounded-2xl p-6 lg:p-8">
        <div className="bg-aurora-mesh pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -right-12 -top-28 h-72 w-72 opacity-80">
          <LottieOrb className="h-full w-full" />
        </div>
        <div className="relative z-[1]">
          <span className="chip">
            <span className="bg-aurora-emerald h-1.5 w-1.5 rounded-full shadow-[0_0_8px_2px_hsl(var(--aurora-emerald)/0.6)]" />
            Live · Operations
          </span>
          <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight lg:text-[2rem]">
            Operations <span className="aurora-text">command center</span>
          </h2>
          <p className="text-balance mt-2 max-w-xl text-sm text-muted-foreground">
            Trading, inventory, finance and people — refreshed straight from your workspace.
          </p>
        </div>
      </section>

      {summary.isError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <span>Summary could not be loaded: {toMessage(summary.error)}.</span>
          <Button variant="outline" size="sm" onClick={() => void summary.refetch()}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.isPending
          ? Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="h-[126px] rounded-lg" />)
          : statCards.map((card, index) => <StatCard key={card.label} index={index} {...card} />)}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Panel title="Monthly sales" description="Invoiced totals over the last six months">
          {summary.isPending ? (
            <ChartSkeleton />
          ) : summary.isError ? (
            <ErrorState message={toMessage(summary.error)} onRetry={() => void summary.refetch()} />
          ) : monthlySales.length === 0 ? (
            <EmptyState message="No invoiced sales recorded yet." />
          ) : (
            <MonthlySalesChart data={monthlySales} />
          )}
        </Panel>

        <RecentActivity
          salesOrders={data?.recentSalesOrders ?? []}
          deliveries={data?.recentDeliveries ?? []}
          loading={summary.isPending}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Panel title="Low stock alerts" description="Products at or below their reorder level">
          {summary.isPending ? (
            <ChartSkeleton />
          ) : (
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                <Boxes className="h-6 w-6" />
              </div>
              <div>
                <p className="stat-numeral font-display text-3xl font-semibold tracking-tight">
                  {counts?.lowStock ?? 0}
                </p>
                <p className="text-xs text-muted-foreground">products need replenishment</p>
              </div>
            </div>
          )}
        </Panel>
      </section>
    </div>
  );
}
