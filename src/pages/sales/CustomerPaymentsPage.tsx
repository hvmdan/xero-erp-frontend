import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  createCustomerPayment,
  listCustomerPayments,
  listSalesInvoices,
  type CreateCustomerPaymentInput,
  type CustomerPayment,
} from '@/lib/api/sales';
import { listCustomers } from '@/lib/api/partners';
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

const METHOD_OPTIONS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CARD', label: 'Card' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'OTHER', label: 'Other' },
];

const formSchema = z.object({
  customerId: z.string().min(1, 'Customer is required.'),
  invoiceId: z.string().optional(),
  amount: z.string().min(1, 'Amount is required.'),
  method: z.enum(['CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER']),
  reference: z.string().optional(),
  paidAt: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  customerId: '',
  invoiceId: '',
  amount: '0',
  method: 'CASH',
  reference: '',
  paidAt: '',
  notes: '',
};

const dateOnly = (value: string | null) => (value ? value.slice(0, 10) : '');

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

export function CustomerPaymentsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const customers = useQuery({
    queryKey: ['customers', 'options'],
    queryFn: () => listCustomers({ limit: 100 }),
  });
  const invoices = useQuery({
    queryKey: ['sales-invoices', 'options'],
    queryFn: () => listSalesInvoices({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['customer-payments', { page, limit, search }],
    queryFn: () =>
      listCustomerPayments({
        page,
        limit,
        search: search || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreateCustomerPaymentInput) => createCustomerPayment(payload),
    onSuccess: () => {
      toast.success('Payment recorded.');
      void queryClient.invalidateQueries({ queryKey: ['customer-payments'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const customerOptions = (customers.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const invoiceOptions = (invoices.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.number} — ${item.customer?.name ?? ''}`,
  }));

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: CreateCustomerPaymentInput = {
      customerId: values.customerId,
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

  const columns: Column<CustomerPayment>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'customer', header: 'Customer', render: (row) => row.customer?.name ?? '—' },
    { key: 'invoice', header: 'Invoice', render: (row) => row.invoice?.number ?? '—' },
    { key: 'amount', header: 'Amount', render: (row) => money(row.amount) },
    {
      key: 'method',
      header: 'Method',
      render: (row) => <Badge variant="outline">{row.method.replace(/_/g, ' ').toLowerCase()}</Badge>,
    },
    { key: 'paidAt', header: 'Paid at', render: (row) => dateOnly(row.paidAt) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Customer payments</h2>
          <p className="mt-1 text-sm text-muted-foreground">Record payments received from customers.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New payment
        </Button>
      </div>

      <Panel
        title="Customer payments"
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

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New payment</DialogTitle>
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
            <FormField label="Method" htmlFor="method" error={form.formState.errors.method?.message}>
              <SelectField
                id="method"
                value={form.watch('method')}
                onChange={(value) => form.setValue('method', value as FormValues['method'], { shouldValidate: true })}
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
