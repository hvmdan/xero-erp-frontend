import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ban, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createPurchaseInvoice,
  listPurchaseInvoices,
  voidPurchaseInvoice,
  type CreatePurchaseInvoiceInput,
  type InvoiceStatus,
  type PurchaseInvoice,
} from '@/lib/api/purchasing';
import { listSuppliers } from '@/lib/api/partners';
import { listProducts } from '@/lib/api/catalog';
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

const STATUS_OPTIONS: Array<{ value: InvoiceStatus; label: string }> = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ISSUED', label: 'Issued' },
  { value: 'PARTIALLY_PAID', label: 'Partially paid' },
  { value: 'PAID', label: 'Paid' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'VOID', label: 'Void' },
];

const statusVariant: Record<InvoiceStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  ISSUED: 'default',
  PARTIALLY_PAID: 'warning',
  PAID: 'success',
  OVERDUE: 'destructive',
  CANCELLED: 'secondary',
  VOID: 'secondary',
};

const lineSchema = z.object({
  productId: z.string().optional(),
  description: z.string().min(1, 'Description is required.'),
  quantity: z.string().min(1, 'Quantity is required.'),
  unitCost: z.string().min(1, 'Unit cost is required.'),
  taxRate: z.string().optional(),
});

const formSchema = z.object({
  supplierId: z.string().min(1, 'Supplier is required.'),
  issueDate: z.string().optional(),
  dueDate: z.string().min(1, 'Due date is required.'),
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
  issueDate: '',
  dueDate: '',
  currency: 'USD',
  notes: '',
  lines: [emptyLine()],
};

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString() : '—');

export function PurchaseInvoicesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [voidTarget, setVoidTarget] = useState<PurchaseInvoice | null>(null);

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
    queryKey: ['purchase-invoices', { page, limit, search, status }],
    queryFn: () =>
      listPurchaseInvoices({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreatePurchaseInvoiceInput) => createPurchaseInvoice(payload),
    onSuccess: () => {
      toast.success('Bill created.');
      void queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const voidMutation = useMutation({
    mutationFn: (id: string) => voidPurchaseInvoice(id),
    onSuccess: () => {
      toast.success('Bill voided.');
      void queryClient.invalidateQueries({ queryKey: ['purchase-invoices'] });
      setVoidTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const supplierOptions = (suppliers.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.sku} — ${item.name}`,
  }));

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: CreatePurchaseInvoiceInput = {
      supplierId: values.supplierId,
      issueDate: values.issueDate || undefined,
      dueDate: values.dueDate,
      currency: values.currency || 'USD',
      notes: values.notes || undefined,
      lines: values.lines.map((line) => ({
        productId: line.productId || undefined,
        description: line.description,
        quantity: Number(line.quantity),
        unitCost: Number(line.unitCost),
        taxRate: line.taxRate ? Number(line.taxRate) : 0,
      })),
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<PurchaseInvoice>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'supplier', header: 'Supplier', render: (row) => row.supplier?.name ?? '—' },
    { key: 'issueDate', header: 'Issue date', render: (row) => formatDate(row.issueDate) },
    { key: 'dueDate', header: 'Due date', render: (row) => formatDate(row.dueDate) },
    { key: 'total', header: 'Total', render: (row) => money(row.total) },
    { key: 'amountPaid', header: 'Amount paid', render: (row) => money(row.amountPaid) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-16 text-right',
      render: (row) =>
        row.status !== 'VOID' && row.status !== 'CANCELLED' ? (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setVoidTarget(row)} aria-label="Void bill">
              <Ban className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Bills</h2>
          <p className="mt-1 text-sm text-muted-foreground">Supplier invoices awaiting payment.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New bill
        </Button>
      </div>

      <Panel
        title="Bills"
        description={meta ? `${meta.total} bill${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search bills…"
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
          emptyMessage="No bills yet. Create your first bill."
          page={page}
          limit={limit}
          total={meta?.total ?? 0}
          onPageChange={setPage}
        />
      </Panel>

      <Dialog open={formOpen} onOpenChange={(open) => setFormOpen(open)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>New bill</DialogTitle>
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
            <FormField label="Issue date" htmlFor="issueDate">
              <Input id="issueDate" type="date" {...form.register('issueDate')} />
            </FormField>
            <FormField label="Due date" htmlFor="dueDate" error={form.formState.errors.dueDate?.message}>
              <Input id="dueDate" type="date" {...form.register('dueDate')} />
            </FormField>

            <FormField label="Lines" className="sm:col-span-2">
              <div className="space-y-2">
                {lines.fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 items-start gap-2">
                    <div className="col-span-12 sm:col-span-3">
                      <SelectField
                        value={form.watch(`lines.${index}.productId`) ?? ''}
                        onChange={(value) =>
                          form.setValue(`lines.${index}.productId`, value, { shouldValidate: true })
                        }
                        options={productOptions}
                        placeholder="No product"
                      />
                    </div>
                    <div className="col-span-12 sm:col-span-3">
                      <Input placeholder="Description" {...form.register(`lines.${index}.description`)} />
                      {form.formState.errors.lines?.[index]?.description && (
                        <p className="mt-1 text-xs text-destructive">
                          {form.formState.errors.lines?.[index]?.description?.message}
                        </p>
                      )}
                    </div>
                    <div className="col-span-4 sm:col-span-2">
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
                    <div className="col-span-4 sm:col-span-2">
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
                    <div className="col-span-3 sm:col-span-1">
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
                Create bill
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(voidTarget)}
        onOpenChange={(open) => {
          if (!open) setVoidTarget(null);
        }}
        title="Void bill"
        description={`Void bill “${voidTarget?.number ?? ''}”? This cannot be undone.`}
        confirmLabel="Void"
        busy={voidMutation.isPending}
        onConfirm={() => voidTarget && voidMutation.mutate(voidTarget.id)}
      />
    </div>
  );
}
