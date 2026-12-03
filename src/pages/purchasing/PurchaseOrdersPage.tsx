import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ban, Check, FileDown, Paperclip, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  cancelPurchaseOrder,
  confirmPurchaseOrder,
  createPurchaseOrder,
  deletePurchaseOrder,
  getPurchaseOrder,
  listPurchaseOrders,
  updatePurchaseOrder,
  type CreatePurchaseOrderInput,
  type OrderStatus,
  type PurchaseOrder,
  type PurchaseOrderLineInput,
} from '@/lib/api/purchasing';
import { listSuppliers } from '@/lib/api/partners';
import { listProducts } from '@/lib/api/catalog';
import { documentsApi } from '@/lib/api/documents';
import { toMessage } from '@/lib/api/client';
import { useInitialSearch } from '@/lib/hooks/useInitialSearch';
import { DataTable, type Column } from '@/components/common/DataTable';
import { AttachmentsCard } from '@/components/common/AttachmentsCard';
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

const STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'PARTIALLY_FULFILLED', label: 'Partially fulfilled' },
  { value: 'FULFILLED', label: 'Fulfilled' },
  { value: 'INVOICED', label: 'Invoiced' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'CLOSED', label: 'Closed' },
];

const statusVariant: Record<OrderStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  CONFIRMED: 'default',
  PARTIALLY_FULFILLED: 'warning',
  FULFILLED: 'success',
  INVOICED: 'success',
  CANCELLED: 'destructive',
  CLOSED: 'secondary',
};

const lineSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  description: z.string().optional(),
  quantity: z.string().min(1, 'Quantity is required.'),
  unitCost: z.string().min(1, 'Unit cost is required.'),
  taxRate: z.string().optional(),
});

const formSchema = z.object({
  supplierId: z.string().min(1, 'Supplier is required.'),
  orderDate: z.string().optional(),
  expectedDate: z.string().optional(),
  currency: z.string(),
  notes: z.string().optional(),
  lines: z.array(lineSchema).min(1, 'Add at least one line.'),
});

type FormValues = z.infer<typeof formSchema>;

const emptyLine = (): FormValues['lines'][number] => ({
  productId: '',
  description: '',
  quantity: '1',
  unitCost: '0',
  taxRate: '0',
});

const defaultValues: FormValues = {
  supplierId: '',
  orderDate: '',
  expectedDate: '',
  currency: 'USD',
  notes: '',
  lines: [emptyLine()],
};

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString() : '—');

export function PurchaseOrdersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const initialSearch = useInitialSearch();
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PurchaseOrder | null>(null);
  const [cancelTarget, setCancelTarget] = useState<PurchaseOrder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PurchaseOrder | null>(null);
  const [attachTarget, setAttachTarget] = useState<PurchaseOrder | null>(null);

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

  const list = useQuery({
    queryKey: ['purchase-orders', { page, limit, search, status }],
    queryFn: () =>
      listPurchaseOrders({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreatePurchaseOrderInput) =>
      editing ? updatePurchaseOrder(editing.id, payload) : createPurchaseOrder(payload),
    onSuccess: () => {
      toast.success(editing ? 'Purchase order updated.' : 'Purchase order created.');
      void queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => confirmPurchaseOrder(id),
    onSuccess: () => {
      toast.success('Purchase order confirmed.');
      void queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelPurchaseOrder(id),
    onSuccess: () => {
      toast.success('Purchase order cancelled.');
      void queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      setCancelTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePurchaseOrder(id),
    onSuccess: () => {
      toast.success('Purchase order deleted.');
      void queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const supplierOptions = (suppliers.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.sku} — ${item.name}`,
  }));

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = async (row: PurchaseOrder) => {
    try {
      const result = await queryClient.fetchQuery({
        queryKey: ['purchase-order', row.id],
        queryFn: () => getPurchaseOrder(row.id),
      });
      const detail = result.data;
      setEditing(row);
      form.reset({
        supplierId: detail.supplierId,
        orderDate: detail.orderDate ? detail.orderDate.slice(0, 10) : '',
        expectedDate: detail.expectedDate ? detail.expectedDate.slice(0, 10) : '',
        currency: detail.currency,
        notes: detail.notes ?? '',
        lines: detail.lines.map((line) => ({
          productId: line.productId,
          description: line.description ?? '',
          quantity: line.quantity,
          unitCost: line.unitCost,
          taxRate: line.taxRate,
        })),
      });
      setFormOpen(true);
    } catch (error) {
      toast.error(toMessage(error));
    }
  };

  const submit = form.handleSubmit((values) => {
    const orderLines: PurchaseOrderLineInput[] = values.lines.map((line) => ({
      productId: line.productId,
      description: line.description || undefined,
      quantity: Number(line.quantity),
      unitCost: Number(line.unitCost),
      taxRate: line.taxRate ? Number(line.taxRate) : 0,
    }));
    const payload: CreatePurchaseOrderInput = {
      supplierId: values.supplierId,
      orderDate: values.orderDate || undefined,
      expectedDate: values.expectedDate || undefined,
      currency: values.currency || 'USD',
      notes: values.notes || undefined,
      lines: orderLines,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<PurchaseOrder>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'supplier', header: 'Supplier', render: (row) => row.supplier?.name ?? '—' },
    { key: 'orderDate', header: 'Order date', render: (row) => formatDate(row.orderDate) },
    { key: 'total', header: 'Total', render: (row) => money(row.total) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    { key: 'lines', header: 'Lines', render: (row) => <span className="tabular-nums">{row._count?.lines ?? 0}</span> },
    {
      key: 'actions',
      header: '',
      className: 'w-40 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void documentsApi.purchaseOrderPdf(row.id, row.number).catch((error) => toast.error(toMessage(error)))}
            aria-label="Download PDF"
          >
            <FileDown className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setAttachTarget(row)} aria-label="Manage attachments">
            <Paperclip className="h-4 w-4" />
          </Button>
          {row.status === 'DRAFT' && (
            <>
              <Button variant="ghost" size="icon" onClick={() => void openEdit(row)} aria-label="Edit order">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => confirmMutation.mutate(row.id)}
                aria-label="Confirm order"
              >
                <Check className="h-4 w-4 text-emerald-500" />
              </Button>
            </>
          )}
          {(row.status === 'DRAFT' || row.status === 'CONFIRMED') && (
            <Button variant="ghost" size="icon" onClick={() => setCancelTarget(row)} aria-label="Cancel order">
              <Ban className="h-4 w-4 text-amber-500" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete order">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Purchase orders</h2>
          <p className="mt-1 text-sm text-muted-foreground">Orders placed with your suppliers.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New purchase order
        </Button>
      </div>

      <Panel
        title="Purchase orders"
        description={meta ? `${meta.total} order${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search orders…"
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
          emptyMessage="No purchase orders yet. Create your first order."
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
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit purchase order' : 'New purchase order'}</DialogTitle>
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
            <FormField label="Currency" htmlFor="currency">
              <Input id="currency" {...form.register('currency')} />
            </FormField>
            <FormField label="Order date" htmlFor="orderDate">
              <Input id="orderDate" type="date" {...form.register('orderDate')} />
            </FormField>
            <FormField label="Expected date" htmlFor="expectedDate">
              <Input id="expectedDate" type="date" {...form.register('expectedDate')} />
            </FormField>

            <FormField label="Lines" className="sm:col-span-2">
              <div className="space-y-2">
                {lines.fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 items-start gap-2">
                    <div className="col-span-12 sm:col-span-4">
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
                    <div className="col-span-6 sm:col-span-2">
                      <Input placeholder="Description" {...form.register(`lines.${index}.description`)} />
                    </div>
                    <div className="col-span-6 sm:col-span-2">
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
                    <div className="col-span-6 sm:col-span-2">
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
                    <div className="col-span-5 sm:col-span-1">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Tax %"
                        {...form.register(`lines.${index}.taxRate`)}
                      />
                    </div>
                    <div className="col-span-1 flex justify-end">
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
                {editing ? 'Save changes' : 'Create order'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        title="Cancel purchase order"
        description={`Cancel order “${cancelTarget?.number ?? ''}”? This cannot be undone.`}
        confirmLabel="Cancel order"
        busy={cancelMutation.isPending}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete purchase order"
        description={`This will permanently delete “${deleteTarget?.number ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />

      <Dialog
        open={Boolean(attachTarget)}
        onOpenChange={(open) => {
          if (!open) setAttachTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Attachments — {attachTarget?.number}</DialogTitle>
          </DialogHeader>
          {attachTarget && <AttachmentsCard entityType="purchaseOrder" entityId={attachTarget.id} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
