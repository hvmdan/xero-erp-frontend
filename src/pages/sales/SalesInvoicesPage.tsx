import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ban, FileDown, Paperclip, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createSalesInvoice,
  listSalesInvoices,
  voidSalesInvoice,
  type CreateSalesInvoiceInput,
  type InvoiceStatus,
  type SalesInvoice,
} from '@/lib/api/sales';
import { listCustomers } from '@/lib/api/partners';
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

const STATUS_OPTIONS = [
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
  unitPrice: z.string().min(1, 'Unit price is required.'),
  taxRate: z.string().optional(),
});

const formSchema = z.object({
  customerId: z.string().min(1, 'Customer is required.'),
  issueDate: z.string().optional(),
  dueDate: z.string().min(1, 'Due date is required.'),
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
};

const defaultValues: FormValues = {
  customerId: '',
  issueDate: '',
  dueDate: '',
  currency: 'USD',
  notes: '',
  lines: [{ ...emptyLine }],
};

const dateOnly = (value: string | null) => (value ? value.slice(0, 10) : '');

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

export function SalesInvoicesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const initialSearch = useInitialSearch();
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [voidTarget, setVoidTarget] = useState<SalesInvoice | null>(null);
  const [attachTarget, setAttachTarget] = useState<SalesInvoice | null>(null);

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

  const list = useQuery({
    queryKey: ['sales-invoices', { page, limit, search, status }],
    queryFn: () =>
      listSalesInvoices({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreateSalesInvoiceInput) => createSalesInvoice(payload),
    onSuccess: () => {
      toast.success('Invoice created.');
      void queryClient.invalidateQueries({ queryKey: ['sales-invoices'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const voidMutation = useMutation({
    mutationFn: (id: string) => voidSalesInvoice(id),
    onSuccess: () => {
      toast.success('Invoice voided.');
      void queryClient.invalidateQueries({ queryKey: ['sales-invoices'] });
      setVoidTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const customerOptions = (customers.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.sku} — ${item.name}`,
  }));

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: CreateSalesInvoiceInput = {
      customerId: values.customerId,
      issueDate: values.issueDate || undefined,
      dueDate: values.dueDate,
      currency: values.currency,
      notes: values.notes || undefined,
      lines: values.lines.map((line) => ({
        productId: line.productId || undefined,
        description: line.description,
        quantity: Number(line.quantity),
        unitPrice: Number(line.unitPrice),
        taxRate: line.taxRate ? Number(line.taxRate) : 0,
      })),
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<SalesInvoice>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'customer', header: 'Customer', render: (row) => row.customer?.name ?? '—' },
    { key: 'issueDate', header: 'Issue date', render: (row) => dateOnly(row.issueDate) },
    { key: 'dueDate', header: 'Due date', render: (row) => dateOnly(row.dueDate) },
    { key: 'total', header: 'Total', render: (row) => money(row.total) },
    { key: 'amountPaid', header: 'Paid', render: (row) => money(row.amountPaid) },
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
      className: 'w-28 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => void documentsApi.salesInvoicePdf(row.id, row.number).catch((error) => toast.error(toMessage(error)))}
            aria-label="Download PDF"
          >
            <FileDown className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setAttachTarget(row)}
            aria-label="Manage attachments"
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          {row.status !== 'VOID' && row.status !== 'CANCELLED' ? (
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setVoidTarget(row)} aria-label="Void invoice">
              <Ban className="h-4 w-4 text-destructive" />
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Invoices</h2>
          <p className="mt-1 text-sm text-muted-foreground">Issue and manage customer invoices.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New invoice
        </Button>
      </div>

      <Panel
        title="Sales invoices"
        description={meta ? `${meta.total} invoice${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search invoices…"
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
          emptyMessage="No invoices yet. Create your first invoice."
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>New invoice</DialogTitle>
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
            <FormField label="Issue date" htmlFor="issueDate">
              <Input id="issueDate" type="date" {...form.register('issueDate')} />
            </FormField>
            <FormField label="Due date" htmlFor="dueDate" error={form.formState.errors.dueDate?.message}>
              <Input id="dueDate" type="date" {...form.register('dueDate')} />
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
                      <FormField label="Product" htmlFor={`lines.${index}.productId`}>
                        <SelectField
                          id={`lines.${index}.productId`}
                          value={form.watch(`lines.${index}.productId`) ?? ''}
                          onChange={(value) => form.setValue(`lines.${index}.productId`, value)}
                          options={productOptions}
                          placeholder="No product"
                        />
                      </FormField>
                      <FormField
                        label="Description"
                        error={form.formState.errors.lines?.[index]?.description?.message}
                      >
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
                Create invoice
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
        title="Void invoice"
        description={`This will void “${voidTarget?.number ?? ''}”.`}
        confirmLabel="Void invoice"
        busy={voidMutation.isPending}
        onConfirm={() => voidTarget && voidMutation.mutate(voidTarget.id)}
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
          {attachTarget && <AttachmentsCard entityType="salesInvoice" entityId={attachTarget.id} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
