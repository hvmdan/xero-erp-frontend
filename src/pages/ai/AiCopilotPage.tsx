import { useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Banknote,
  Boxes,
  DollarSign,
  Lightbulb,
  RefreshCw,
  Send,
  ShoppingCart,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import { aiApi, type AiMessage, type DemandForecast, type InventoryRecommendation } from '@/lib/api/ai';
import { listProducts } from '@/lib/api/catalog';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { SelectField } from '@/components/common/FormField';
import { Panel, PanelSkeleton } from '@/components/dashboard/Panel';
import { StatCard } from '@/components/dashboard/StatCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

const money = (value: number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value);

const SUGGESTIONS = [
  'How is revenue trending?',
  'Which invoices are overdue?',
  'What stock do I need to reorder?',
  'Who are my top customers?',
  'Give me a business overview',
];

type Tab = 'assistant' | 'insights' | 'forecast';

const urgencyVariant: Record<InventoryRecommendation['urgency'], 'destructive' | 'warning' | 'success'> = {
  critical: 'destructive',
  warning: 'warning',
  healthy: 'success',
};

export function AiCopilotPage() {
  const [tab, setTab] = useState<Tab>('assistant');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
            <Sparkles className="h-[18px] w-[18px] text-primary" />
            AI Copilot
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ask questions about your business and forecast demand from live ERP data.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-border/70 bg-card/70 p-1">
          {(['assistant', 'insights', 'forecast'] as Tab[]).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={tab === value ? 'aurora' : 'ghost'}
              className="capitalize"
              onClick={() => setTab(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      </div>

      {tab === 'assistant' && <AssistantPanel />}
      {tab === 'insights' && <InsightsPanel />}
      {tab === 'forecast' && <ForecastPanel />}
    </div>
  );
}

function AssistantPanel() {
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const chat = useMutation({
    mutationFn: (message: string) => aiApi.chat({ message, conversationId }),
    onSuccess: (result, sentMessage) => {
      setConversationId(result.data.conversationId);
      setMessages((current) => [
        ...current,
        { id: `${result.data.message.id}-u`, role: 'user', content: sentMessage, createdAt: result.data.message.createdAt },
        result.data.message,
      ]);
      setInput('');
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }));
    },
  });

  const send = (value: string) => {
    const message = value.trim();
    if (!message || chat.isPending) return;
    setInput(message);
    chat.mutate(message);
  };

  return (
    <Panel
      title="Assistant"
      description="Grounded in your live revenue, receivables, inventory and customer data."
      action={
        messages.length > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMessages([]);
              setConversationId(undefined);
            }}
          >
            New chat
          </Button>
        ) : undefined
      }
    >
      <div ref={scrollRef} className="max-h-[440px] space-y-4 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <div className="space-y-3 py-4">
            <p className="text-sm text-muted-foreground">Try one of these to get started:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  className="rounded-full border border-border/70 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={cn('flex gap-3', message.role === 'user' ? 'justify-end' : 'justify-start')}
          >
            {message.role !== 'user' && (
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,hsl(var(--aurora-iris)),hsl(var(--aurora-cyan)))] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
            )}
            <div
              className={cn(
                'max-w-[78%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                message.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border/70 bg-muted/40',
              )}
            >
              {message.content}
            </div>
          </div>
        ))}

        {chat.isPending && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Thinking…
          </div>
        )}

        {chat.isError && <p className="text-sm text-destructive">{toMessage(chat.error)}</p>}
      </div>

      <form
        className="mt-4 flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
      >
        <Input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about revenue, stock, overdue invoices…"
          disabled={chat.isPending}
        />
        <Button type="submit" variant="aurora" disabled={chat.isPending || input.trim().length === 0}>
          {chat.isPending ? <Spinner /> : <Send className="h-4 w-4" />}
          Send
        </Button>
      </form>
    </Panel>
  );
}

function InsightsPanel() {
  const insights = useQuery({ queryKey: ['ai', 'insights'], queryFn: () => aiApi.insights() });

  if (insights.isLoading) {
    return (
      <Panel title="Business insights">
        <PanelSkeleton rows={5} />
      </Panel>
    );
  }
  if (insights.isError || !insights.data) {
    return (
      <Panel title="Business insights">
        <p className="text-sm text-destructive">{toMessage(insights.error)}</p>
      </Panel>
    );
  }

  const { snapshot, insights: bullets } = insights.data.data;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={`Revenue (${snapshot.window.days}d)`}
          value={money(snapshot.revenue.current)}
          numeric={snapshot.revenue.current}
          format={(value) => money(value)}
          hint={`${snapshot.revenue.changePct >= 0 ? '+' : ''}${snapshot.revenue.changePct}% vs prior period`}
          icon={DollarSign}
          tone={snapshot.revenue.changePct >= 0 ? 'emerald' : 'amber'}
          index={0}
        />
        <StatCard
          label="Receivables"
          value={money(snapshot.receivables.outstanding)}
          hint={`${snapshot.receivables.overdueCount} overdue · ${money(snapshot.receivables.overdueAmount)}`}
          icon={Banknote}
          tone="indigo"
          index={1}
        />
        <StatCard
          label="Low stock items"
          value={String(snapshot.inventory.lowStockCount)}
          hint={`Inventory value ${money(snapshot.inventory.inventoryValue)}`}
          icon={Boxes}
          tone={snapshot.inventory.lowStockCount > 0 ? 'amber' : 'emerald'}
          index={2}
        />
        <StatCard
          label="Open sales orders"
          value={String(snapshot.salesOrders.open)}
          hint={`Payables ${money(snapshot.payables.outstanding)}`}
          icon={ShoppingCart}
          tone="cyan"
          index={3}
        />
      </div>

      <Panel
        title="Generated insights"
        description={`Auto-generated from live metrics at ${new Date(snapshot.generatedAt).toLocaleString()}`}
      >
        <ul className="space-y-3">
          {bullets.map((insight) => (
            <li key={insight} className="flex items-start gap-3 text-sm">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Lightbulb className="h-3.5 w-3.5" />
              </span>
              <span className="text-muted-foreground">{insight}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Top products" description="By invoiced revenue this period">
          {snapshot.topProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No product sales in this period.</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {snapshot.topProducts.map((product) => (
                <li key={product.name} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="truncate">{product.name}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{product.quantity} units</span>
                    <span className="font-medium">{money(product.revenue)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Top customers" description="By invoiced revenue this period">
          {snapshot.topCustomers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No customer sales in this period.</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {snapshot.topCustomers.map((customer) => (
                <li key={customer.name} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="flex items-center gap-2 truncate">
                    <UserRound className="h-3.5 w-3.5 text-muted-foreground" />
                    {customer.name}
                  </span>
                  <span className="font-medium">{money(customer.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function ForecastPanel() {
  const [productId, setProductId] = useState('');
  const [horizon, setHorizon] = useState('6');
  const [view, setView] = useState<'demand' | 'inventory'>('demand');

  const products = useQuery({ queryKey: ['products', 'options'], queryFn: () => listProducts({ limit: 100 }) });
  const productOptions = (products.data?.data ?? []).map((product) => ({
    value: product.id,
    label: `${product.sku} — ${product.name}`,
  }));

  const demand = useQuery({
    queryKey: ['ai', 'forecast', 'demand', productId, horizon],
    queryFn: () => aiApi.forecastDemand({ productId: productId || undefined, horizon: Number(horizon) }),
    enabled: view === 'demand',
  });

  const inventory = useQuery({
    queryKey: ['ai', 'forecast', 'inventory'],
    queryFn: () => aiApi.forecastInventory(),
    enabled: view === 'inventory',
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 rounded-xl border border-border/70 bg-card/70 p-1">
        {(['demand', 'inventory'] as const).map((value) => (
          <Button
            key={value}
            size="sm"
            variant={view === value ? 'aurora' : 'ghost'}
            className="capitalize"
            onClick={() => setView(value)}
          >
            {value === 'demand' ? 'Demand forecast' : 'Reorder plan'}
          </Button>
        ))}
      </div>

      {view === 'demand' ? (
        <Panel
          title="Demand forecast"
          description="Least-squares trend with month-of-year seasonality."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => demand.refetch()}
              disabled={demand.isFetching}
            >
              <RefreshCw className={cn('h-3.5 w-3.5', demand.isFetching && 'animate-spin')} />
              Refresh
            </Button>
          }
        >
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <SelectField
              value={productId}
              onChange={setProductId}
              options={productOptions}
              placeholder="All products (aggregate)"
            />
            <SelectField
              value={horizon}
              onChange={setHorizon}
              options={[3, 6, 9, 12].map((months) => ({ value: String(months), label: `Next ${months} months` }))}
            />
          </div>

          {demand.isLoading ? (
            <PanelSkeleton rows={4} />
          ) : demand.isError || !demand.data ? (
            <p className="text-sm text-destructive">{toMessage(demand.error)}</p>
          ) : (
            <DemandChart data={demand.data.data} />
          )}
        </Panel>
      ) : (
        <Panel
          title="Reorder plan"
          description="Recommended purchase quantities based on 90-day sales velocity."
        >
          {inventory.isLoading ? (
            <PanelSkeleton rows={5} />
          ) : inventory.isError || !inventory.data ? (
            <p className="text-sm text-destructive">{toMessage(inventory.error)}</p>
          ) : (
            <InventoryTable rows={inventory.data.data} />
          )}
        </Panel>
      )}
    </div>
  );
}

function DemandChart({ data }: { data: DemandForecast }) {
  const lastHistory = data.history[data.history.length - 1]?.value;
  const chartData = [
    ...data.history.map((point) => ({ period: point.period, actual: point.value })),
    ...data.forecast.map((point, index) => ({
      period: point.period,
      forecast: point.value,
      ...(index === 0 ? { actual: lastHistory } : {}),
    })),
  ];

  const TrendIcon = data.trend === 'up' ? TrendingUp : data.trend === 'down' ? TrendingDown : Sparkles;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="aurora">{data.method}</Badge>
        <Badge variant={data.confidence === 'high' ? 'success' : data.confidence === 'medium' ? 'warning' : 'secondary'}>
          {data.confidence} confidence
        </Badge>
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <TrendIcon className="h-4 w-4" />
          {data.trend} {data.trendPct !== 0 && `(${data.trendPct}%)`}
        </span>
        <span className="text-sm text-muted-foreground">
          Avg {money(data.averageMonthly)} / month
        </span>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="actualFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8ecf3" />
          <XAxis dataKey="period" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={48} />
          <Tooltip />
          <Area
            type="monotone"
            dataKey="actual"
            name="Actual"
            stroke="#6366f1"
            strokeWidth={2}
            fill="url(#actualFill)"
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="forecast"
            name="Forecast"
            stroke="#22d3ee"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function InventoryTable({ rows }: { rows: InventoryRecommendation[] }) {
  const [page, setPage] = useState(1);
  const limit = 10;
  const paged = rows.slice((page - 1) * limit, page * limit);
  const columns: Column<InventoryRecommendation>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{row.product.name}</p>
          <p className="font-mono text-xs text-muted-foreground">{row.product.sku}</p>
        </div>
      ),
    },
    {
      key: 'onHand',
      header: 'On hand',
      render: (row) => (
        <span className="text-sm">
          {row.onHand}
          <span className="ml-1 text-xs text-muted-foreground">/ reorder {row.reorderLevel}</span>
        </span>
      ),
    },
    {
      key: 'velocity',
      header: 'Monthly velocity',
      render: (row) => <span className="text-sm">{row.monthlyVelocity}</span>,
    },
    {
      key: 'cover',
      header: 'Days of cover',
      render: (row) => <span className="text-sm">{row.daysOfCover ?? '—'}</span>,
    },
    {
      key: 'recommended',
      header: 'Recommended order',
      render: (row) => (
        <span className="text-sm font-medium">{row.recommendedOrder > 0 ? row.recommendedOrder : '—'}</span>
      ),
    },
    {
      key: 'urgency',
      header: 'Urgency',
      render: (row) => (
        <Badge variant={urgencyVariant[row.urgency]} className="gap-1 capitalize">
          {row.urgency === 'critical' && <AlertTriangle className="h-3 w-3" />}
          {row.urgency}
        </Badge>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={paged}
      rowKey={(row) => row.product.id}
      loading={false}
      emptyMessage="Every tracked product is well stocked."
      page={page}
      limit={limit}
      total={rows.length}
      onPageChange={setPage}
    />
  );
}
