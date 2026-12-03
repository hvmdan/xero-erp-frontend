import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createGoodsReceipt,
  listGoodsReceipts,
  postGoodsReceipt,
  type CreateGoodsReceiptInput,
  type DocumentStatus,
  type GoodsReceipt,
} from '@/lib/api/purchasing';
import { listSuppliers } from '@/lib/api/partners';
import { listProducts } from '@/lib/api/catalog';
import { listWarehouses } from '@/lib/api/inventory';
import { toMessage } from '@/lib/api/client';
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

const STATUS_OPTIONS: Array<{ value: DocumentStatus; label: string }> = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const statusVariant: Record<DocumentStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  POSTED: 'success',
  CANCELLED: 'destructive',
};

const lineSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  quantity: z.string().min(1, 'Quantity is required.'),
  unitCost: z.string().min(1, 'Unit cost is required.'),
});

const formSchema = z.object({
  supplierId: z.string().min(1, 'Supplier is required.'),
  warehouseId: z.string().min(1, 'Warehouse is required.'),
  receivedAt: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(lineSchema).min(1, 'Add at least one line.'),
});

type FormValues = z.infer<typeof formSchema>;

const emptyLine = (): FormValues['lines'][number] => ({
  productId: '',
  quantity: '1',
  unitCost: '0',
});

const defaultValues: FormValues = {
  supplierId: '',
  warehouseId: '',
  receivedAt: '',
  notes: '',
  lines: [emptyLine()],
};

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString() : '—');

export function GoodsReceiptsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [postTarget, setPostTarget] = useState<GoodsReceipt | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });
  const lines = useFieldArray({ control: form.control, name: 'lines' });

  const suppliers = useQuery({
    queryKey: ['suppliers', 'options'],
    queryFn: () => listSuppliers({ limit: 100 }),
  });
  const products = useQuery({
    queryKey: ['products', 'options'],
    queryFn: () => listProducts({ limit: 100 }),
  });
  const warehouses = useQuery({
    queryKey: ['warehouses', 'options'],
    queryFn: () => listWarehouses({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['goods-receipts', { page, limit, search, status }],
    queryFn: () =>
      listGoodsReceipts({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreateGoodsReceiptInput) => createGoodsReceipt(payload),
    onSuccess: () => {
      toast.success('Goods receipt created.');
      void queryClient.invalidateQueries({ queryKey: ['goods-receipts'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const postMutation = useMutation({
    mutationFn: (id: string) => postGoodsReceipt(id),
    onSuccess: () => {
      toast.success('Goods receipt posted.');
      void queryClient.invalidateQueries({ queryKey: ['goods-receipts'] });
      setPostTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const supplierOptions = (suppliers.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.sku} — ${item.name}`,
  }));
  const warehouseOptions = (warehouses.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.code} — ${item.name}`,
  }));

  const warehouseName = (id: string) => (warehouses.data?.data ?? []).find((item) => item.id === id)?.name;

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: CreateGoodsReceiptInput = {
      supplierId: values.supplierId,
      warehouseId: values.warehouseId,
      receivedAt: values.receivedAt || undefined,
      notes: values.notes || undefined,
      lines: values.lines.map((line) => ({
        productId: line.productId,
        quantity: Number(line.quantity),
        unitCost: Number(line.unitCost),
      })),
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<GoodsReceipt>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'supplier', header: 'Supplier', render: (row) => row.supplier?.name ?? '—' },
    { key: 'receivedAt', header: 'Received at', render: (row) => formatDate(row.receivedAt) },
    {
      key: 'warehouse',
      header: 'Warehouse',
      render: (row) => (row.warehouseId ? warehouseName(row.warehouseId) ?? row.warehouseId : '—'),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    { key: 'lines', header: 'Lines', render: (row) => <span className="tabular-nums">{row._count?.lines ?? 0}</span> },
    {
      key: 'actions',
      header: '',
      className: 'w-16 text-right',
      render: (row) =>
        row.status === 'DRAFT' ? (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setPostTarget(row)} aria-label="Post receipt">
              <Send className="h-4 w-4 text-emerald-500" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Goods receipts</h2>
          <p className="mt-1 text-sm text-muted-foreground">Record stock received from suppliers.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New goods receipt
        </Button>
      </div>

      <Panel
        title="Goods receipts"
        description={meta ? `${meta.total} receipt${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search receipts…"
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
          emptyMessage="No goods receipts yet. Record your first receipt."
          page={page}
          limit={limit}
          total={meta?.total ?? 0}
          onPageChange={setPage}
        />
      </Panel>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => setFormOpen(open)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>New goods receipt</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="Supplier" htmlFor="supplierId" error={form.formState.errors.supplierId?.message}>
              <SelectField
                id="supplierId"
                value={form.watch('supplierId')}
                onChange={(value) => form.setValue('supplierId', value, { shouldValidate: true })}
                options={supplierOptions}
                placeholder="Select supplier"
              />
            </FormField>
            <FormField label="Warehouse" htmlFor="warehouseId" error={form.formState.errors.warehouseId?.message}>
              <SelectField
                id="warehouseId"
                value={form.watch('warehouseId')}
                onChange={(value) => form.setValue('warehouseId', value, { shouldValidate: true })}
                options={warehouseOptions}
                placeholder="Select warehouse"
              />
            </FormField>
            <FormField label="Received at" htmlFor="receivedAt" className="sm:col-span-2">
              <Input id="receivedAt" type="date" {...form.register('receivedAt')} />
            </FormField>

            <FormField label="Lines" className="sm:col-span-2">
              <div className="space-y-2">
                {lines.fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 items-start gap-2">
                    <div className="col-span-12 sm:col-span-6">
                      <SelectField
                        value={form.watch(`lines.${index}.productId`)}
                        onChange={(value) =>
                          form.setValue(`lines.${index}.productId`, value, { shouldValidate: true })
                        }
                        options={productOptions}
                        placeholder="Select product"
                      />
                      {form.formState.errors.lines?.[index]?.productId && (
                        <p className="mt-1 text-xs text-destructive">
                          {form.formState.errors.lines?.[index]?.productId?.message}
                        </p>
                      )}
                    </div>
                    <div className="col-span-5 sm:col-span-3">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Qty"
                        {...form.register(`lines.${index}.quantity`)}
                      />
                      {form.formState.errors.lines?.[index]?.quantity && (
                        <p className="mt-1 text-xs text-destructive">
                          {form.formState.errors.lines?.[index]?.quantity?.message}
                        </p>
                      )}
                    </div>
                    <div className="col-span-5 sm:col-span-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Unit cost"
                        {...form.register(`lines.${index}.unitCost`)}
                      />
                      {form.formState.errors.lines?.[index]?.unitCost && (
                        <p className="mt-1 text-xs text-destructive">
                          {form.formState.errors.lines?.[index]?.unitCost?.message}
                        </p>
                      )}
                    </div>
                    <div className="col-span-2 sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => lines.remove(index)}
                        aria-label="Remove line"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => lines.append(emptyLine())}
              >
                <Plus className="h-4 w-4" /> Add line
              </Button>
            </FormField>

            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>

            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                Create receipt
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(postTarget)}
        onOpenChange={(open) => {
          if (!open) setPostTarget(null);
        }}
        title="Post goods receipt"
        description={`Post receipt “${postTarget?.number ?? ''}”? Stock levels will be updated.`}
        confirmLabel="Post"
        busy={postMutation.isPending}
        onConfirm={() => postTarget && postMutation.mutate(postTarget.id)}
      />
    </div>
  );
}
