import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ban, Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  cancelSalesOrder,
  confirmSalesOrder,
  createSalesOrder,
  deleteSalesOrder,
  getSalesOrder,
  listSalesOrders,
  updateSalesOrder,
  type CreateSalesOrderInput,
  type OrderStatus,
  type SalesOrder,
  type SalesOrderLineInput,
} from '@/lib/api/sales';
import { listCustomers } from '@/lib/api/partners';
import { listProducts } from '@/lib/api/catalog';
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
  unitPrice: z.string().min(1, 'Unit price is required.'),
  taxRate: z.string().optional(),
  discount: z.string().optional(),
});

const formSchema = z.object({
  customerId: z.string().min(1, 'Customer is required.'),
  orderDate: z.string().optional(),
  expectedDate: z.string().optional(),
  currency: z.string().min(1, 'Currency is required.'),
  notes: z.string().optional(),
  lines: z.array(lineSchema).min(1, 'Add at least one line.'),
});

type FormValues = z.infer<typeof formSchema>;

const emptyLine: FormValues['lines'][number] = {
  productId: '',
  description: '',
  quantity: '1',
  unitPrice: '0',
  taxRate: '0',
  discount: '0',
};

const defaultValues: FormValues = {
  customerId: '',
  orderDate: '',
  expectedDate: '',
  currency: 'USD',
  notes: '',
  lines: [{ ...emptyLine }],
};

const dateOnly = (value: string | null) => (value ? value.slice(0, 10) : '');

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

export function SalesOrdersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const initialSearch = useInitialSearch();
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SalesOrder | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SalesOrder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SalesOrder | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'lines' });

  const customers = useQuery({
    queryKey: ['customers', 'options'],
    queryFn: () => listCustomers({ limit: 100 }),
  });
  const products = useQuery({
    queryKey: ['products', 'options'],
    queryFn: () => listProducts({ limit: 100 }),
  });

  const detail = useQuery({
    queryKey: ['sales-order', editing?.id],
    queryFn: () => getSalesOrder(editing!.id),
    enabled: Boolean(editing),
  });

  useEffect(() => {
    if (!editing || !detail.data) return;
    const order = detail.data.data;
    form.reset({
      customerId: order.customerId,
      orderDate: dateOnly(order.orderDate),
      expectedDate: dateOnly(order.expectedDate),
      currency: order.currency,
      notes: order.notes ?? '',
      lines: order.lines.map((line) => ({
        productId: line.productId,
        description: line.description ?? '',
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        taxRate: line.taxRate,
        discount: line.discount,
      })),
    });
  }, [editing, detail.data, form]);

  const list = useQuery({
    queryKey: ['sales-orders', { page, limit, search, status }],
    queryFn: () =>
      listSalesOrders({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreateSalesOrderInput) =>
      editing ? updateSalesOrder(editing.id, payload) : createSalesOrder(payload),
    onSuccess: () => {
      toast.success(editing ? 'Sales order updated.' : 'Sales order created.');
      void queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => confirmSalesOrder(id),
    onSuccess: () => {
      toast.success('Sales order confirmed.');
      void queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelSalesOrder(id),
    onSuccess: () => {
      toast.success('Sales order cancelled.');
      void queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      setCancelTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSalesOrder(id),
    onSuccess: () => {
      toast.success('Sales order deleted.');
      void queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const customerOptions = (customers.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.sku} — ${item.name}`,
  }));

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: SalesOrder) => {
    form.reset(defaultValues);
    setEditing(row);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const lines: SalesOrderLineInput[] = values.lines.map((line) => ({
      productId: line.productId,
      description: line.description || undefined,
      quantity: Number(line.quantity),
      unitPrice: Number(line.unitPrice),
      taxRate: line.taxRate ? Number(line.taxRate) : 0,
      discount: line.discount ? Number(line.discount) : 0,
    }));
    const payload: CreateSalesOrderInput = {
      customerId: values.customerId,
      orderDate: values.orderDate || undefined,
      expectedDate: values.expectedDate || undefined,
      currency: values.currency,
      notes: values.notes || undefined,
      lines,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<SalesOrder>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'customer', header: 'Customer', render: (row) => row.customer?.name ?? '—' },
    { key: 'orderDate', header: 'Order date', render: (row) => dateOnly(row.orderDate) },
    { key: 'total', header: 'Total', render: (row) => money(row.total) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={statusVariant[row.status]}>{row.status.replace(/_/g, ' ').toLowerCase()}</Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-32 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.status === 'DRAFT' && (
            <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit sales order">
              <Pencil className="h-4 w-4" />
            </Button>
          )}
          {row.status === 'DRAFT' && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => confirmMutation.mutate(row.id)}
              aria-label="Confirm sales order"
            >
              <Check className="h-4 w-4" />
            </Button>
          )}
          {(row.status === 'DRAFT' || row.status === 'CONFIRMED') && (
            <Button variant="ghost" size="icon" onClick={() => setCancelTarget(row)} aria-label="Cancel sales order">
              <Ban className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete sales order">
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
          <h2 className="text-2xl font-semibold tracking-tight">Sales orders</h2>
          <p className="mt-1 text-sm text-muted-foreground">Create and manage customer sales orders.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New sales order
        </Button>
      </div>

      <Panel
        title="Sales orders"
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
              placeholder="Search sales orders…"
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
          emptyMessage="No sales orders yet. Create your first order."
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
            <DialogTitle>{editing ? 'Edit sales order' : 'New sales order'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="Customer" htmlFor="customerId" error={form.formState.errors.customerId?.message}>
              <SelectField
                id="customerId"
                value={form.watch('customerId')}
                onChange={(value) => form.setValue('customerId', value, { shouldValidate: true })}
                options={customerOptions}
                placeholder="Select customer"
              />
            </FormField>
            <FormField label="Currency" htmlFor="currency" error={form.formState.errors.currency?.message}>
              <Input id="currency" {...form.register('currency')} />
            </FormField>
            <FormField label="Order date" htmlFor="orderDate">
              <Input id="orderDate" type="date" {...form.register('orderDate')} />
            </FormField>
            <FormField label="Expected date" htmlFor="expectedDate">
              <Input id="expectedDate" type="date" {...form.register('expectedDate')} />
            </FormField>
            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>

            <div className="sm:col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium">Lines</span>
                <Button type="button" variant="outline" size="sm" onClick={() => append({ ...emptyLine })}>
                  <Plus className="h-4 w-4" /> Add line
                </Button>
              </div>
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="rounded-lg border border-border/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Line {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => remove(index)}
                        aria-label="Remove line"
                        disabled={fields.length === 1}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        label="Product"
                        htmlFor={`lines.${index}.productId`}
                        error={form.formState.errors.lines?.[index]?.productId?.message}
                      >
                        <SelectField
                          id={`lines.${index}.productId`}
                          value={form.watch(`lines.${index}.productId`)}
                          onChange={(value) =>
                            form.setValue(`lines.${index}.productId`, value, { shouldValidate: true })
                          }
                          options={productOptions}
                          placeholder="Select product"
                        />
                      </FormField>
                      <FormField label="Description">
                        <Input {...form.register(`lines.${index}.description`)} />
                      </FormField>
                      <FormField label="Quantity" error={form.formState.errors.lines?.[index]?.quantity?.message}>
                        <Input type="number" step="1" min="0" {...form.register(`lines.${index}.quantity`)} />
                      </FormField>
                      <FormField label="Unit price" error={form.formState.errors.lines?.[index]?.unitPrice?.message}>
                        <Input type="number" step="0.01" min="0" {...form.register(`lines.${index}.unitPrice`)} />
                      </FormField>
                      <FormField label="Tax rate (%)">
                        <Input type="number" step="0.01" min="0" {...form.register(`lines.${index}.taxRate`)} />
                      </FormField>
                      <FormField label="Discount">
                        <Input type="number" step="0.01" min="0" {...form.register(`lines.${index}.discount`)} />
                      </FormField>
                    </div>
                  </div>
                ))}
              </div>
            </div>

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
        title="Cancel sales order"
        description={`This will cancel “${cancelTarget?.number ?? ''}”.`}
        confirmLabel="Cancel order"
        busy={cancelMutation.isPending}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete sales order"
        description={`This will permanently delete “${deleteTarget?.number ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
