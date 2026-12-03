import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createSupplier,
  deleteSupplier,
  listSuppliers,
  updateSupplier,
  type PartnerStatus,
  type Supplier,
  type SupplierInput,
} from '@/lib/api/partners';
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
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'ARCHIVED', label: 'Archived' },
];

const TYPE_OPTIONS = [
  { value: 'COMPANY', label: 'Company' },
  { value: 'INDIVIDUAL', label: 'Individual' },
];

const statusVariant: Record<PartnerStatus, BadgeProps['variant']> = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  ARCHIVED: 'destructive',
};

const formSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  code: z.string().optional(),
  type: z.enum(['COMPANY', 'INDIVIDUAL']),
  contactName: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  taxId: z.string().optional(),
  currency: z.string().optional(),
  paymentTerms: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ARCHIVED']),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: '',
  code: '',
  type: 'COMPANY',
  contactName: '',
  email: '',
  phone: '',
  taxId: '',
  currency: 'USD',
  paymentTerms: '30',
  status: 'ACTIVE',
  notes: '',
};

export function SuppliersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const initialSearch = useInitialSearch();
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState<string | undefined>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const list = useQuery({
    queryKey: ['suppliers', { page, limit, search, status, sortBy, sortOrder }],
    queryFn: () =>
      listSuppliers({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
        sortBy,
        sortOrder,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: SupplierInput) =>
      editing ? updateSupplier(editing.id, payload) : createSupplier(payload),
    onSuccess: () => {
      toast.success(editing ? 'Supplier updated.' : 'Supplier created.');
      void queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSupplier(id),
    onSuccess: () => {
      toast.success('Supplier deleted.');
      void queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: Supplier) => {
    setEditing(row);
    form.reset({
      name: row.name,
      code: row.code ?? '',
      type: row.type,
      contactName: row.contactName ?? '',
      email: row.email ?? '',
      phone: row.phone ?? '',
      taxId: row.taxId ?? '',
      currency: row.currency,
      paymentTerms: String(row.paymentTerms ?? ''),
      status: row.status,
      notes: row.notes ?? '',
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: SupplierInput = {
      name: values.name,
      code: values.code || undefined,
      type: values.type,
      contactName: values.contactName || undefined,
      email: values.email || undefined,
      phone: values.phone || undefined,
      taxId: values.taxId || undefined,
      currency: values.currency || undefined,
      paymentTerms: values.paymentTerms ? Number(values.paymentTerms) : undefined,
      status: values.status,
      notes: values.notes || undefined,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const onSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder((order) => (order === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const columns: Column<Supplier>[] = [
    { key: 'code', header: 'Code', sortable: true, render: (row) => row.code ?? '—' },
    { key: 'name', header: 'Name', sortable: true, render: (row) => <span className="font-medium">{row.name}</span> },
    {
      key: 'contact',
      header: 'Contact',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate">{row.contactName ?? '—'}</p>
          {row.email && <p className="truncate text-xs text-muted-foreground">{row.email}</p>}
        </div>
      ),
    },
    { key: 'paymentTerms', header: 'Terms', render: (row) => `${row.paymentTerms} days` },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit supplier">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete supplier">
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
          <h2 className="text-2xl font-semibold tracking-tight">Suppliers</h2>
          <p className="mt-1 text-sm text-muted-foreground">Manage suppliers and their payment terms.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New supplier
        </Button>
      </div>

      <Panel
        title="Supplier directory"
        description={meta ? `${meta.total} supplier${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search suppliers…"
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
          emptyMessage="No suppliers yet. Create your first supplier to get started."
          page={page}
          limit={limit}
          total={meta?.total ?? 0}
          onPageChange={setPage}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={onSort}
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
            <DialogTitle>{editing ? 'Edit supplier' : 'New supplier'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message} className="sm:col-span-2">
              <Input id="name" {...form.register('name')} />
            </FormField>
            <FormField label="Code" htmlFor="code" hint="Optional internal reference.">
              <Input id="code" {...form.register('code')} />
            </FormField>
            <FormField label="Type" htmlFor="type">
              <SelectField
                id="type"
                value={form.watch('type')}
                onChange={(value) => form.setValue('type', value as FormValues['type'])}
                options={TYPE_OPTIONS}
              />
            </FormField>
            <FormField label="Contact name" htmlFor="contactName">
              <Input id="contactName" {...form.register('contactName')} />
            </FormField>
            <FormField label="Email" htmlFor="email">
              <Input id="email" type="email" {...form.register('email')} />
            </FormField>
            <FormField label="Phone" htmlFor="phone">
              <Input id="phone" {...form.register('phone')} />
            </FormField>
            <FormField label="Tax ID" htmlFor="taxId">
              <Input id="taxId" {...form.register('taxId')} />
            </FormField>
            <FormField label="Currency" htmlFor="currency" hint="3-letter ISO code.">
              <Input id="currency" maxLength={3} {...form.register('currency')} />
            </FormField>
            <FormField label="Payment terms" htmlFor="paymentTerms" hint="Days until payment is due.">
              <Input id="paymentTerms" type="number" min="0" {...form.register('paymentTerms')} />
            </FormField>
            <FormField label="Status" htmlFor="status">
              <SelectField
                id="status"
                value={form.watch('status')}
                onChange={(value) => form.setValue('status', value as FormValues['status'])}
                options={STATUS_OPTIONS}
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
                {editing ? 'Save changes' : 'Create supplier'}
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
        title="Delete supplier"
        description={`This will permanently delete “${deleteTarget?.name ?? ''}”. Suppliers with transactions cannot be deleted.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
