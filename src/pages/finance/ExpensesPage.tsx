import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, CreditCard, Pencil, Plus, Search, Send, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  accountsApi,
  expensesApi,
  type Expense,
  type ExpenseInput,
  type ExpenseQuery,
  type ExpenseStatus,
} from '@/lib/api/finance';
import { listSuppliers } from '@/lib/api/partners';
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

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'PAID', label: 'Paid' },
];

const statusVariant: Record<ExpenseStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  SUBMITTED: 'warning',
  APPROVED: 'default',
  REJECTED: 'destructive',
  PAID: 'success',
};

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

const formatDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString() : '—';

const formSchema = z.object({
  description: z.string().min(1, 'Description is required.'),
  category: z.string().optional(),
  amount: z.string().min(1, 'Amount is required.'),
  taxAmount: z.string().optional(),
  accountId: z.string().optional(),
  supplierId: z.string().optional(),
  incurredAt: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  description: '',
  category: '',
  amount: '',
  taxAmount: '0',
  accountId: '',
  supplierId: '',
  incurredAt: new Date().toISOString().slice(0, 10),
  notes: '',
};

export function ExpensesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const accounts = useQuery({
    queryKey: ['accounts', 'options'],
    queryFn: () => accountsApi.list({ limit: 100 }),
  });
  const suppliers = useQuery({
    queryKey: ['suppliers', 'options'],
    queryFn: () => listSuppliers({ limit: 100 }),
  });

  const query: ExpenseQuery = {
    page,
    limit,
    search: search || undefined,
    status: (status || undefined) as ExpenseStatus | undefined,
  };

  const list = useQuery({
    queryKey: ['expenses', query],
    queryFn: () => expensesApi.list(query),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: ExpenseInput) =>
      editing ? expensesApi.update(editing.id, payload) : expensesApi.create(payload),
    onSuccess: () => {
      toast.success(editing ? 'Expense updated.' : 'Expense created.');
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => expensesApi.remove(id),
    onSuccess: () => {
      toast.success('Expense deleted.');
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const submitMutation = useMutation({
    mutationFn: (id: string) => expensesApi.submit(id),
    onSuccess: () => {
      toast.success('Expense submitted.');
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => expensesApi.approve(id),
    onSuccess: () => {
      toast.success('Expense approved.');
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => expensesApi.reject(id),
    onSuccess: () => {
      toast.success('Expense rejected.');
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const payMutation = useMutation({
    mutationFn: (id: string) => expensesApi.pay(id),
    onSuccess: () => {
      toast.success('Expense paid.');
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const accountOptions = (accounts.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.code} · ${item.name}`,
  }));
  const supplierOptions = (suppliers.data?.data ?? []).map((item) => ({
    value: item.id,
    label: item.code ? `${item.name} (${item.code})` : item.name,
  }));

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: Expense) => {
    setEditing(row);
    form.reset({
      description: row.description,
      category: row.category ?? '',
      amount: String(row.amount),
      taxAmount: String(row.taxAmount),
      accountId: row.accountId ?? '',
      supplierId: row.supplierId ?? '',
      incurredAt: row.incurredAt ? row.incurredAt.slice(0, 10) : '',
      notes: row.notes ?? '',
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: ExpenseInput = {
      description: values.description,
      category: values.category || undefined,
      amount: Number(values.amount),
      taxAmount: values.taxAmount ? Number(values.taxAmount) : undefined,
      accountId: values.accountId || undefined,
      supplierId: values.supplierId || undefined,
      incurredAt: values.incurredAt || undefined,
      notes: values.notes || undefined,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Expense>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    {
      key: 'description',
      header: 'Description',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.description}</p>
          {row.category && <p className="truncate text-xs text-muted-foreground">{row.category}</p>}
        </div>
      ),
    },
    { key: 'amount', header: 'Amount', render: (row) => money(row.amount) },
    { key: 'incurredAt', header: 'Incurred', render: (row) => formatDate(row.incurredAt) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-40 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.status === 'DRAFT' && (
            <>
              <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit expense">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => submitMutation.mutate(row.id)}
                aria-label="Submit expense"
              >
                <Send className="h-4 w-4" />
              </Button>
            </>
          )}
          {row.status === 'SUBMITTED' && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => approveMutation.mutate(row.id)}
                aria-label="Approve expense"
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => rejectMutation.mutate(row.id)}
                aria-label="Reject expense"
              >
                <X className="h-4 w-4" />
              </Button>
            </>
          )}
          {row.status === 'APPROVED' && (
            <Button variant="ghost" size="icon" onClick={() => payMutation.mutate(row.id)} aria-label="Pay expense">
              <CreditCard className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete expense">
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
          <h2 className="text-2xl font-semibold tracking-tight">Expenses</h2>
          <p className="mt-1 text-sm text-muted-foreground">Track, approve and pay operating expenses.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New expense
        </Button>
      </div>

      <Panel
        title="Expenses"
        description={meta ? `${meta.total} expense${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search expenses…"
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
          emptyMessage="No expenses yet. Record your first expense."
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit expense' : 'New expense'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField
              label="Description"
              htmlFor="description"
              error={form.formState.errors.description?.message}
              className="sm:col-span-2"
            >
              <Input id="description" {...form.register('description')} />
            </FormField>
            <FormField label="Category" htmlFor="category">
              <Input id="category" {...form.register('category')} />
            </FormField>
            <FormField label="Incurred date" htmlFor="incurredAt">
              <Input id="incurredAt" type="date" {...form.register('incurredAt')} />
            </FormField>
            <FormField label="Amount" htmlFor="amount" error={form.formState.errors.amount?.message}>
              <Input id="amount" type="number" step="0.01" min="0" {...form.register('amount')} />
            </FormField>
            <FormField label="Tax amount" htmlFor="taxAmount">
              <Input id="taxAmount" type="number" step="0.01" min="0" {...form.register('taxAmount')} />
            </FormField>
            <FormField label="Account" htmlFor="accountId">
              <SelectField
                id="accountId"
                value={form.watch('accountId') ?? ''}
                onChange={(value) => form.setValue('accountId', value)}
                options={accountOptions}
                placeholder="No account"
              />
            </FormField>
            <FormField label="Supplier" htmlFor="supplierId">
              <SelectField
                id="supplierId"
                value={form.watch('supplierId') ?? ''}
                onChange={(value) => form.setValue('supplierId', value)}
                options={supplierOptions}
                placeholder="No supplier"
              />
            </FormField>
            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create expense'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete expense"
        description={`This will permanently delete “${deleteTarget?.number ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
