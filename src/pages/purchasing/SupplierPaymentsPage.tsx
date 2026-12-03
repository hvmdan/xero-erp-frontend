import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  createSupplierPayment,
  listPurchaseInvoices,
  listSupplierPayments,
  type CreateSupplierPaymentInput,
  type PaymentMethod,
  type SupplierPayment,
} from '@/lib/api/purchasing';
import { listSuppliers } from '@/lib/api/partners';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { FormField, SelectField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const METHOD_OPTIONS: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CARD', label: 'Card' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'OTHER', label: 'Other' },
];

const METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank transfer',
  CARD: 'Card',
  CHEQUE: 'Cheque',
  OTHER: 'Other',
};

const formSchema = z.object({
  supplierId: z.string().min(1, 'Supplier is required.'),
  invoiceId: z.string().optional(),
  amount: z.string().min(1, 'Amount is required.'),
  method: z.enum(['CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER']),
  reference: z.string().optional(),
  paidAt: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  supplierId: '',
  invoiceId: '',
  amount: '0',
  method: 'BANK_TRANSFER',
  reference: '',
  paidAt: '',
  notes: '',
};

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString() : '—');

export function SupplierPaymentsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const suppliers = useQuery({
    queryKey: ['suppliers', 'options'],
    queryFn: () => listSuppliers({ limit: 100 }),
  });
  const invoices = useQuery({
    queryKey: ['purchase-invoices', 'options'],
    queryFn: () => listPurchaseInvoices({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['supplier-payments', { page, limit, search, method }],
    queryFn: () =>
      listSupplierPayments({
        page,
        limit,
        search: search || undefined,
        method: method || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreateSupplierPaymentInput) => createSupplierPayment(payload),
    onSuccess: () => {
      toast.success('Payment recorded.');
      void queryClient.invalidateQueries({ queryKey: ['supplier-payments'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const supplierOptions = (suppliers.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const invoiceOptions = (invoices.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.number} — ${item.supplier?.name ?? ''}`,
  }));

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: CreateSupplierPaymentInput = {
      supplierId: values.supplierId,
      invoiceId: values.invoiceId || undefined,
      amount: Number(values.amount),
      method: values.method,
      reference: values.reference || undefined,
      paidAt: values.paidAt || undefined,
      notes: values.notes || undefined,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<SupplierPayment>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'supplier', header: 'Supplier', render: (row) => row.supplier?.name ?? '—' },
    { key: 'invoice', header: 'Invoice', render: (row) => row.invoice?.number ?? '—' },
    { key: 'amount', header: 'Amount', render: (row) => money(row.amount) },
    { key: 'method', header: 'Method', render: (row) => METHOD_LABELS[row.method] },
    { key: 'paidAt', header: 'Paid at', render: (row) => formatDate(row.paidAt) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Supplier payments</h2>
          <p className="mt-1 text-sm text-muted-foreground">Payments made to your suppliers.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New payment
        </Button>
      </div>

      <Panel
        title="Supplier payments"
        description={meta ? `${meta.total} payment${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search payments…"
              className="pl-9"
            />
          </div>
          <select
            value={method}
            onChange={(event) => {
              setMethod(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-card/60 px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All methods</option>
            {METHOD_OPTIONS.map((option) => (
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
          emptyMessage="No payments yet. Record your first payment."
          page={page}
          limit={limit}
          total={meta?.total ?? 0}
          onPageChange={setPage}
        />
      </Panel>

      <Dialog open={formOpen} onOpenChange={(open) => setFormOpen(open)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>New supplier payment</DialogTitle>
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
            <FormField label="Invoice" htmlFor="invoiceId">
              <SelectField
                id="invoiceId"
                value={form.watch('invoiceId') ?? ''}
                onChange={(value) => form.setValue('invoiceId', value)}
                options={invoiceOptions}
                placeholder="No invoice"
              />
            </FormField>
            <FormField label="Amount" htmlFor="amount" error={form.formState.errors.amount?.message}>
              <Input id="amount" type="number" step="0.01" min="0" {...form.register('amount')} />
            </FormField>
            <FormField label="Method" htmlFor="method">
              <SelectField
                id="method"
                value={form.watch('method')}
                onChange={(value) => form.setValue('method', value as FormValues['method'])}
                options={METHOD_OPTIONS}
              />
            </FormField>
            <FormField label="Reference" htmlFor="reference">
              <Input id="reference" {...form.register('reference')} />
            </FormField>
            <FormField label="Paid at" htmlFor="paidAt">
              <Input id="paidAt" type="date" {...form.register('paidAt')} />
            </FormField>
            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>

            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                Record payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
