import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  createAdjustment,
  listStock,
  listStockMovements,
  listWarehouses,
  type AdjustmentInput,
  type StockItem,
  type StockMovement,
  type StockMovementType,
} from '@/lib/api/inventory';
import { listProducts } from '@/lib/api/catalog';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { FormField, SelectField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

const formatDate = (value: string) => new Date(value).toLocaleDateString();

const movementLabel = (type: StockMovementType) => type.replace(/_/g, ' ').toLowerCase();

const formSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  warehouseId: z.string().min(1, 'Warehouse is required.'),
  quantity: z.string().min(1, 'Quantity is required.'),
  reason: z.string().min(1, 'Reason is required.'),
  note: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  productId: '',
  warehouseId: '',
  quantity: '',
  reason: '',
  note: '',
};

export function StockPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [mPage, setMPage] = useState(1);
  const [mLimit] = useState(20);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const products = useQuery({
    queryKey: ['products', 'options'],
    queryFn: () => listProducts({ limit: 100 }),
  });
  const warehouses = useQuery({
    queryKey: ['warehouses', 'options'],
    queryFn: () => listWarehouses({ limit: 100 }),
  });

  const stock = useQuery({
    queryKey: ['stock', { page, limit, search }],
    queryFn: () => listStock({ page, limit, search: search || undefined }),
  });

  const movements = useQuery({
    queryKey: ['stock-movements', { mPage, mLimit }],
    queryFn: () => listStockMovements({ page: mPage, limit: mLimit }),
  });

  const adjustmentMutation = useMutation({
    mutationFn: (payload: AdjustmentInput) => createAdjustment(payload),
    onSuccess: () => {
      toast.success('Adjustment recorded.');
      void queryClient.invalidateQueries({ queryKey: ['stock'] });
      void queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      setFormOpen(false);
      form.reset(defaultValues);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.name} (${item.sku})`,
  }));
  const warehouseOptions = (warehouses.data?.data ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: AdjustmentInput = {
      productId: values.productId,
      warehouseId: values.warehouseId,
      quantity: Number(values.quantity),
      reason: values.reason,
      note: values.note || undefined,
    };
    adjustmentMutation.mutate(payload);
  });

  const stockRows = stock.data?.data ?? [];
  const stockMeta = stock.data?.meta;
  const movementRows = movements.data?.data ?? [];
  const movementMeta = movements.data?.meta;

  const stockColumns: Column<StockItem>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.product?.name ?? '—'}</p>
          {row.product?.sku && <p className="truncate font-mono text-xs text-muted-foreground">{row.product.sku}</p>}
        </div>
      ),
    },
    { key: 'warehouse', header: 'Warehouse', render: (row) => row.warehouse?.name ?? '—' },
    { key: 'quantity', header: 'Quantity', render: (row) => row.quantity },
    { key: 'reserved', header: 'Reserved', render: (row) => row.reserved },
    { key: 'avgCost', header: 'Avg. cost', render: (row) => money(row.avgCost) },
  ];

  const movementColumns: Column<StockMovement>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.product?.name ?? '—'}</p>
          {row.product?.sku && <p className="truncate font-mono text-xs text-muted-foreground">{row.product.sku}</p>}
        </div>
      ),
    },
    { key: 'warehouse', header: 'Warehouse', render: (row) => row.warehouse?.name ?? '—' },
    {
      key: 'type',
      header: 'Type',
      render: (row) => <Badge variant="outline">{movementLabel(row.type)}</Badge>,
    },
    { key: 'quantity', header: 'Quantity', render: (row) => row.quantity },
    { key: 'unitCost', header: 'Unit cost', render: (row) => money(row.unitCost) },
    { key: 'reference', header: 'Reference', render: (row) => row.reference ?? '—' },
    { key: 'occurredAt', header: 'Occurred', render: (row) => formatDate(row.occurredAt) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Stock</h2>
          <p className="mt-1 text-sm text-muted-foreground">On-hand quantities and inventory movements.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New adjustment
        </Button>
      </div>

      <Panel
        title="On hand"
        description={stockMeta ? `${stockMeta.total} stock record${stockMeta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search stock…"
              className="pl-9"
            />
          </div>
        </div>

        {stock.isError && <p className="mb-3 text-sm text-destructive">{toMessage(stock.error)}</p>}

        <DataTable
          columns={stockColumns}
          rows={stockRows}
          rowKey={(row) => row.id}
          loading={stock.isPending}
          emptyMessage="No stock records yet."
          page={page}
          limit={limit}
          total={stockMeta?.total ?? 0}
          onPageChange={setPage}
        />
      </Panel>

      <Panel
        title="Recent movements"
        description={
          movementMeta ? `${movementMeta.total} movement${movementMeta.total === 1 ? '' : 's'}` : undefined
        }
      >
        {movements.isError && <p className="mb-3 text-sm text-destructive">{toMessage(movements.error)}</p>}

        <DataTable
          columns={movementColumns}
          rows={movementRows}
          rowKey={(row) => row.id}
          loading={movements.isPending}
          emptyMessage="No stock movements yet."
          page={mPage}
          limit={mLimit}
          total={movementMeta?.total ?? 0}
          onPageChange={setMPage}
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
            <DialogTitle>New adjustment</DialogTitle>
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
            <FormField label="Warehouse" htmlFor="warehouseId" error={form.formState.errors.warehouseId?.message}>
              <SelectField
                id="warehouseId"
                value={form.watch('warehouseId') ?? ''}
                onChange={(value) => form.setValue('warehouseId', value)}
                options={warehouseOptions}
                placeholder="Select warehouse"
              />
            </FormField>
            <FormField label="Quantity" htmlFor="quantity" error={form.formState.errors.quantity?.message}>
              <Input id="quantity" type="number" step="0.01" {...form.register('quantity')} />
            </FormField>
            <FormField label="Reason" htmlFor="reason" error={form.formState.errors.reason?.message}>
              <Input id="reason" {...form.register('reason')} />
            </FormField>
            <FormField label="Note" htmlFor="note" className="sm:col-span-2">
              <Textarea id="note" {...form.register('note')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={adjustmentMutation.isPending}>
                Record adjustment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
