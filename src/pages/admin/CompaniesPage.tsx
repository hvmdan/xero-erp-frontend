import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Landmark, Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { companiesApi, type Company, type CompanyInput } from '@/lib/api/admin';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Panel } from '@/components/dashboard/Panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const formSchema = z.object({
  name: z.string().min(1, 'Name is required.').max(160),
  legalName: z.string().optional(),
  taxId: z.string().optional(),
  email: z.string().email('Enter a valid email.').optional().or(z.literal('')),
  phone: z.string().optional(),
  website: z.string().optional(),
  currency: z.string().length(3, 'Use a 3-letter code.').optional().or(z.literal('')),
  isDefault: z.boolean(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: '',
  legalName: '',
  taxId: '',
  email: '',
  phone: '',
  website: '',
  currency: 'USD',
  isDefault: false,
  isActive: true,
};

export function CompaniesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const list = useQuery({
    queryKey: ['companies', { page, limit }],
    queryFn: () => companiesApi.list({ page, limit }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CompanyInput) =>
      editing ? companiesApi.update(editing.id, payload) : companiesApi.create(payload),
    onSuccess: () => {
      toast.success(editing ? 'Company updated.' : 'Company created.');
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const defaultMutation = useMutation({
    mutationFn: (id: string) => companiesApi.setDefault(id),
    onSuccess: () => {
      toast.success('Default company updated.');
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => companiesApi.remove(id),
    onSuccess: () => {
      toast.success('Company deleted.');
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error(toMessage(error));
      setDeleteTarget(null);
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: Company) => {
    setEditing(row);
    form.reset({
      name: row.name,
      legalName: row.legalName ?? '',
      taxId: row.taxId ?? '',
      email: row.email ?? '',
      phone: row.phone ?? '',
      website: row.website ?? '',
      currency: row.currency,
      isDefault: row.isDefault,
      isActive: row.isActive,
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: CompanyInput = {
      name: values.name,
      legalName: values.legalName || undefined,
      taxId: values.taxId || undefined,
      email: values.email || undefined,
      phone: values.phone || undefined,
      website: values.website || undefined,
      currency: values.currency ? values.currency.toUpperCase() : undefined,
      isDefault: values.isDefault,
      isActive: values.isActive,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Company>[] = [
    {
      key: 'name',
      header: 'Company',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium">{row.name}</span>
          {row.isDefault && (
            <Badge variant="aurora" className="gap-1">
              <Star className="h-3 w-3" /> Default
            </Badge>
          )}
        </div>
      ),
    },
    { key: 'legalName', header: 'Legal name', render: (row) => row.legalName ?? '—' },
    { key: 'taxId', header: 'Tax ID', render: (row) => row.taxId ?? '—' },
    {
      key: 'currency',
      header: 'Currency',
      render: (row) => <span className="font-mono text-xs">{row.currency}</span>,
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) =>
        row.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="secondary">Inactive</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-56 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {!row.isDefault && (
            <Button variant="ghost" size="sm" onClick={() => defaultMutation.mutate(row.id)}>
              Make default
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => setDeleteTarget(row)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Companies</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage multiple legal entities under one tenant, each with its own base currency.
          </p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New company
        </Button>
      </div>

      <Panel title="Entities" description={meta ? `${meta.total} compan${meta.total === 1 ? 'y' : 'ies'}` : undefined}>
        {list.isError && <p className="mb-3 text-sm text-destructive">{toMessage(list.error)}</p>}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={list.isPending}
          emptyMessage="No companies yet. Create your first entity."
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
            <DialogTitle className="flex items-center gap-2">
              <Landmark className="h-5 w-5" /> {editing ? 'Edit company' : 'New company'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4">
            <FormField label="Name" htmlFor="company-name" error={form.formState.errors.name?.message}>
              <Input id="company-name" {...form.register('name')} />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Legal name" htmlFor="company-legal">
                <Input id="company-legal" {...form.register('legalName')} />
              </FormField>
              <FormField label="Tax ID" htmlFor="company-tax">
                <Input id="company-tax" {...form.register('taxId')} />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                label="Email"
                htmlFor="company-email"
                error={form.formState.errors.email?.message}
              >
                <Input id="company-email" type="email" {...form.register('email')} />
              </FormField>
              <FormField label="Phone" htmlFor="company-phone">
                <Input id="company-phone" {...form.register('phone')} />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Website" htmlFor="company-website">
                <Input id="company-website" {...form.register('website')} />
              </FormField>
              <FormField
                label="Base currency"
                htmlFor="company-currency"
                error={form.formState.errors.currency?.message}
              >
                <Input id="company-currency" maxLength={3} {...form.register('currency')} />
              </FormField>
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 rounded border-input" {...form.register('isDefault')} />
                Default entity
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 rounded border-input" {...form.register('isActive')} />
                Active
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create company'}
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
        title="Delete company"
        description={`This will permanently delete “${deleteTarget?.name ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
