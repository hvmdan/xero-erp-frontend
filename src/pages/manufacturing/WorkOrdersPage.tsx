import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  bomsApi,
  workOrdersApi,
  type WorkOrder,
  type WorkOrderInput,
  type WorkOrderStatus,
} from '@/lib/api/manufacturing';
import { listProducts } from '@/lib/api/catalog';
import { listWarehouses } from '@/lib/api/inventory';
import { toMessage } from '@/lib/api/client';
import { useInitialSearch } from '@/lib/hooks/useInitialSearch';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField, SelectField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'RELEASED', label: 'Released' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const statusVariant: Record<WorkOrderStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  RELEASED: 'default',
  IN_PROGRESS: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'destructive',
};

const formatDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString() : '—';

const formSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  bomId: z.string().optional(),
  quantity: z.string().min(1, 'Quantity is required.'),
  warehouseId: z.string().optional(),
  scheduledStart: z.string().optional(),
  scheduledEnd: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  productId: '',
  bomId: '',
  quantity: '1',
  warehouseId: '',
  scheduledStart: '',
  scheduledEnd: '',
  notes: '',
};

export function WorkOrdersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const initialSearch = useInitialSearch();
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [completeTarget, setCompleteTarget] = useState<WorkOrder | null>(null);
  const [producedQty, setProducedQty] = useState('0');
  const [cancelTarget, setCancelTarget] = useState<WorkOrder | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const products = useQuery({
    queryKey: ['products', 'options'],
    queryFn: () => listProducts({ limit: 100 }),
  });
  const warehouses = useQuery({
    queryKey: ['warehouses', 'options'],
    queryFn: () => listWarehouses({ limit: 100 }),
  });
  const boms = useQuery({
    queryKey: ['boms', 'options'],
    queryFn: () => bomsApi.list({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['work-orders', { page, limit, search, status }],
    queryFn: () =>
      workOrdersApi.list({
        page,
        limit,
        search: search || undefined,
        status: (status || undefined) as WorkOrderStatus | undefined,
      }),
  });

  const createMutation = useMutation({
    mutationFn: (payload: WorkOrderInput) => workOrdersApi.create(payload),
    onSuccess: () => {
      toast.success('Work order created.');
      void queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const releaseMutation = useMutation({
    mutationFn: (id: string) => workOrdersApi.release(id),
    onSuccess: () => {
      toast.success('Work order released.');
      void queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const startMutation = useMutation({
    mutationFn: (id: string) => workOrdersApi.start(id),
    onSuccess: () => {
      toast.success('Work order started.');
      void queryClient.invalidateQueries({ queryKey: ['work-orders'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, qty }: { id: string; qty: number }) => workOrdersApi.complete(id, qty),
    onSuccess: () => {
      toast.success('Work order completed.');
      void queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      setCompleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => workOrdersApi.cancel(id),
    onSuccess: () => {
      toast.success('Work order cancelled.');
      void queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      setCancelTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.name} (${item.sku})`,
  }));
  const warehouseOptions = (warehouses.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.code} · ${item.name}`,
  }));
  const bomOptions = (boms.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.name} · v${item.version}`,
  }));

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openComplete = (row: WorkOrder) => {
    setProducedQty(String(row.producedQty));
    setCompleteTarget(row);
  };

  const submit = form.handleSubmit((values) => {
    const payload: WorkOrderInput = {
      productId: values.productId,
      bomId: values.bomId || undefined,
      quantity: Number(values.quantity),
      warehouseId: values.warehouseId || undefined,
      scheduledStart: values.scheduledStart || undefined,
      scheduledEnd: values.scheduledEnd || undefined,
      notes: values.notes || undefined,
    };
    createMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<WorkOrder>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate">{row.product.name}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{row.product.sku}</p>
        </div>
      ),
    },
    { key: 'quantity', header: 'Quantity', render: (row) => String(row.quantity) },
    { key: 'producedQty', header: 'Produced', render: (row) => String(row.producedQty) },
    { key: 'scheduledStart', header: 'Scheduled start', render: (row) => formatDate(row.scheduledStart) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.replace('_', ' ').toLowerCase()}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-56 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.status === 'DRAFT' && (
            <Button variant="ghost" size="sm" onClick={() => releaseMutation.mutate(row.id)}>
              Release
            </Button>
          )}
          {row.status === 'RELEASED' && (
            <Button variant="ghost" size="sm" onClick={() => startMutation.mutate(row.id)}>
              Start
            </Button>
          )}
          {row.status === 'IN_PROGRESS' && (
            <Button variant="ghost" size="sm" onClick={() => openComplete(row)}>
              Complete
            </Button>
          )}
          {(row.status === 'DRAFT' || row.status === 'RELEASED' || row.status === 'IN_PROGRESS') && (
            <Button variant="ghost" size="sm" onClick={() => setCancelTarget(row)}>
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Work Orders</h2>
          <p className="mt-1 text-sm text-muted-foreground">Plan and track production runs on the shop floor.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New work order
        </Button>
      </div>

      <Panel
        title="Work orders"
        description={meta ? `${meta.total} work order${meta.total === 1 ? '' : 's'}` : undefined}
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search work orders…"
              className="pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-card/60 px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {list.isError && <p className="mb-3 text-sm text-destructive">{toMessage(list.error)}</p>}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={list.isPending}
          emptyMessage="No work orders yet. Create your first work order."
          page={page}
          limit={limit}
          total={meta?.total ?? 0}
          onPageChange={setPage}
        />
      </Panel>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New work order</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="Product" htmlFor="productId" error={form.formState.errors.productId?.message}>
              <SelectField
                id="productId"
                value={form.watch('productId') ?? ''}
                onChange={(value) => form.setValue('productId', value)}
                options={productOptions}
                placeholder="Select product"
              />
            </FormField>
            <FormField label="Bill of materials" htmlFor="bomId">
              <SelectField
                id="bomId"
                value={form.watch('bomId') ?? ''}
                onChange={(value) => form.setValue('bomId', value)}
                options={bomOptions}
                placeholder="No BOM"
              />
            </FormField>
            <FormField label="Quantity" htmlFor="quantity" error={form.formState.errors.quantity?.message}>
              <Input id="quantity" type="number" step="0.01" min="0" {...form.register('quantity')} />
            </FormField>
            <FormField label="Warehouse" htmlFor="warehouseId">
              <SelectField
                id="warehouseId"
                value={form.watch('warehouseId') ?? ''}
                onChange={(value) => form.setValue('warehouseId', value)}
                options={warehouseOptions}
                placeholder="No warehouse"
              />
            </FormField>
            <FormField label="Scheduled start" htmlFor="scheduledStart">
              <Input id="scheduledStart" type="date" {...form.register('scheduledStart')} />
            </FormField>
            <FormField label="Scheduled end" htmlFor="scheduledEnd">
              <Input id="scheduledEnd" type="date" {...form.register('scheduledEnd')} />
            </FormField>
            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Create work order
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(completeTarget)}
        onOpenChange={(open) => {
          if (!open) setCompleteTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete work order</DialogTitle>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            <FormField label="Produced quantity" htmlFor="producedQty">
              <Input
                id="producedQty"
                type="number"
                step="0.01"
                min="0"
                value={producedQty}
                onChange={(event) => setProducedQty(event.target.value)}
              />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCompleteTarget(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={completeMutation.isPending}
                onClick={() =>
                  completeTarget && completeMutation.mutate({ id: completeTarget.id, qty: Number(producedQty) })
                }
              >
                Complete
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        title="Cancel work order"
        description={`This will cancel “${cancelTarget?.number ?? ''}”.`}
        confirmLabel="Cancel order"
        busy={cancelMutation.isPending}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
      />
    </div>
  );
}
