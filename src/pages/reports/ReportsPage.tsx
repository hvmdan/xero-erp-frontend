import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Boxes,
  DollarSign,
  Package,
  RefreshCw,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  reportsApi,
  type InventoryValuationRow,
  type LowStockRow,
  type ProfitAndLossRow,
  type TopProductRow,
} from '@/lib/api/reports';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { StatCard } from '@/components/dashboard/StatCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

function ReportTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  emptyMessage,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading: boolean;
  emptyMessage: string;
}) {
  const [page, setPage] = useState(1);
  const limit = 8;
  const paged = rows.slice((page - 1) * limit, page * limit);

  return (
    <DataTable
      columns={columns}
      rows={paged}
      rowKey={rowKey}
      loading={loading}
      emptyMessage={emptyMessage}
      page={page}
      limit={limit}
      total={rows.length}
      onPageChange={setPage}
    />
  );
}

const plColumns: Column<ProfitAndLossRow>[] = [
  { key: 'code', header: 'Code', render: (row) => <span className="font-mono text-xs">{row.code}</span> },
  { key: 'name', header: 'Account', render: (row) => <span className="font-medium">{row.name}</span> },
  { key: 'type', header: 'Type', render: (row) => <span className="text-muted-foreground">{row.type}</span> },
  {
    key: 'amount',
    header: 'Amount',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{money(row.amount)}</span>,
  },
];

const topColumns: Column<TopProductRow>[] = [
  {
    key: 'product',
    header: 'Product',
    render: (row) =>
      row.product ? (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.product.name}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{row.product.sku}</p>
        </div>
      ) : (
        '—'
      ),
  },
  {
    key: 'quantity',
    header: 'Quantity',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.quantity}</span>,
  },
  {
    key: 'revenue',
    header: 'Revenue',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{money(row.revenue)}</span>,
  },
];

const lowStockColumns: Column<LowStockRow>[] = [
  {
    key: 'product',
    header: 'Product',
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate font-medium">{row.product.name}</p>
        <p className="truncate font-mono text-xs text-muted-foreground">{row.product.sku}</p>
      </div>
    ),
  },
  {
    key: 'onHand',
    header: 'On hand',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.onHand}</span>,
  },
  {
    key: 'reorderLevel',
    header: 'Reorder level',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{money(row.reorderLevel)}</span>,
  },
];

const valuationColumns: Column<InventoryValuationRow>[] = [
  {
    key: 'product',
    header: 'Product',
    render: (row) => (
      <div className="min-w-0">
        <p className="truncate font-medium">{row.product.name}</p>
        <p className="truncate font-mono text-xs text-muted-foreground">{row.product.sku}</p>
      </div>
    ),
  },
  { key: 'warehouse', header: 'Warehouse', render: (row) => row.warehouse.name },
  {
    key: 'quantity',
    header: 'Quantity',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.quantity}</span>,
  },
  {
    key: 'unitCost',
    header: 'Unit cost',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{money(row.unitCost)}</span>,
  },
  {
    key: 'value',
    header: 'Value',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{money(row.value)}</span>,
  },
];

export function ReportsPage() {
  const [fromDraft, setFromDraft] = useState('');
  const [toDraft, setToDraft] = useState('');
  const [range, setRange] = useState<{ from?: string; to?: string }>({});

  const profitAndLoss = useQuery({
    queryKey: ['reports', 'profit-and-loss', range],
    queryFn: () => reportsApi.profitAndLoss(range),
  });
  const sales = useQuery({
    queryKey: ['reports', 'sales', range],
    queryFn: () => reportsApi.sales(range),
  });
  const purchases = useQuery({
    queryKey: ['reports', 'purchases', range],
    queryFn: () => reportsApi.purchases(range),
  });
  const topProducts = useQuery({
    queryKey: ['reports', 'top-products', range],
    queryFn: () => reportsApi.topProducts(range),
  });
  const lowStock = useQuery({
    queryKey: ['reports', 'low-stock'],
    queryFn: () => reportsApi.lowStock(),
  });
  const valuation = useQuery({
    queryKey: ['reports', 'inventory-valuation'],
    queryFn: () => reportsApi.inventoryValuation(),
  });

  const applyRange = () => setRange({ from: fromDraft || undefined, to: toDraft || undefined });

  const plRows = profitAndLoss.data?.data.accounts ?? [];
  const topRows = topProducts.data?.data ?? [];
  const lowStockRows = lowStock.data?.data ?? [];
  const valuationRows = valuation.data?.data.items ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Reports</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Sales, purchasing and inventory insights across your workspace.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">From</span>
          <Input
            type="date"
            value={fromDraft}
            onChange={(event) => setFromDraft(event.target.value)}
            className="w-44"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">To</span>
          <Input
            type="date"
            value={toDraft}
            onChange={(event) => setToDraft(event.target.value)}
            className="w-44"
          />
        </label>
        <Button variant="aurora" onClick={applyRange}>
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      </div>

      <Panel
        title="Profit & loss"
        description="Revenue, expenses and net income for the selected period."
      >
        {profitAndLoss.isError && (
          <p className="mb-3 text-sm text-destructive">{toMessage(profitAndLoss.error)}</p>
        )}
        {profitAndLoss.data ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Revenue"
              value={money(profitAndLoss.data.data.revenue)}
              icon={TrendingUp}
              tone="emerald"
              index={0}
            />
            <StatCard
              label="Expenses"
              value={money(profitAndLoss.data.data.expenses)}
              icon={TrendingDown}
              tone="amber"
              index={1}
            />
            <StatCard
              label="Net income"
              value={money(profitAndLoss.data.data.netIncome)}
              icon={DollarSign}
              tone="primary"
              index={2}
            />
          </div>
        ) : (
          profitAndLoss.isPending && <p className="text-sm text-muted-foreground">Loading…</p>
        )}
        <div className="mt-4">
          <ReportTable
            columns={plColumns}
            rows={plRows}
            rowKey={(row) => row.accountId}
            loading={profitAndLoss.isPending}
            emptyMessage="No ledger activity in this period."
          />
        </div>
      </Panel>

      <Panel title="Sales" description="Orders recorded for the selected period.">
        {sales.isError && <p className="mb-3 text-sm text-destructive">{toMessage(sales.error)}</p>}
        {sales.data ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Orders"
              value={String(sales.data.data.totals.count)}
              icon={ShoppingCart}
              tone="indigo"
              index={0}
            />
            <StatCard
              label="Subtotal"
              value={money(sales.data.data.totals.subtotal)}
              icon={DollarSign}
              tone="primary"
              index={1}
            />
            <StatCard
              label="Tax"
              value={money(sales.data.data.totals.tax)}
              icon={DollarSign}
              tone="amber"
              index={2}
            />
            <StatCard
              label="Total"
              value={money(sales.data.data.totals.total)}
              icon={TrendingUp}
              tone="emerald"
              index={3}
            />
          </div>
        ) : (
          sales.isPending && <p className="text-sm text-muted-foreground">Loading…</p>
        )}
      </Panel>

      <Panel title="Purchases" description="Supplier orders recorded for the selected period.">
        {purchases.isError && (
          <p className="mb-3 text-sm text-destructive">{toMessage(purchases.error)}</p>
        )}
        {purchases.data ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <StatCard
              label="Orders"
              value={String(purchases.data.data.totals.count)}
              icon={Package}
              tone="cyan"
              index={0}
            />
            <StatCard
              label="Total"
              value={money(purchases.data.data.totals.total)}
              icon={DollarSign}
              tone="primary"
              index={1}
            />
          </div>
        ) : (
          purchases.isPending && <p className="text-sm text-muted-foreground">Loading…</p>
        )}
      </Panel>

      <Panel title="Top products" description="Best sellers by revenue for the selected period.">
        {topProducts.isError && (
          <p className="mb-3 text-sm text-destructive">{toMessage(topProducts.error)}</p>
        )}
        <ReportTable
          columns={topColumns}
          rows={topRows}
          rowKey={(row) => row.product?.id ?? `${row.quantity}-${row.revenue}`}
          loading={topProducts.isPending}
          emptyMessage="No product sales in this period."
        />
      </Panel>

      <Panel title="Low stock" description="Products at or below their reorder level.">
        {lowStock.isError && <p className="mb-3 text-sm text-destructive">{toMessage(lowStock.error)}</p>}
        <ReportTable
          columns={lowStockColumns}
          rows={lowStockRows}
          rowKey={(row) => row.product.id}
          loading={lowStock.isPending}
          emptyMessage="Everything is above its reorder level."
        />
      </Panel>

      <Panel title="Inventory valuation" description="Current stock value across all warehouses.">
        {valuation.isError && (
          <p className="mb-3 text-sm text-destructive">{toMessage(valuation.error)}</p>
        )}
        {valuation.data ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Total value"
              value={money(valuation.data.data.totalValue)}
              icon={Boxes}
              tone="indigo"
              index={0}
            />
          </div>
        ) : (
          valuation.isPending && <p className="text-sm text-muted-foreground">Loading…</p>
        )}
        <div className="mt-4">
          <ReportTable
            columns={valuationColumns}
            rows={valuationRows}
            rowKey={(row) => `${row.product.id}-${row.warehouse.id}`}
            loading={valuation.isPending}
            emptyMessage="No inventory to value yet."
          />
        </div>
      </Panel>
    </div>
  );
}
