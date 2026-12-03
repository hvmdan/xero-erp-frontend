import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  accountsApi,
  type Account,
  type AccountType,
} from '@/lib/api/finance';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField, SelectField } from '@/components/common/FormField';
import { Panel } from '@/components/dashboard/Panel';
import { Badge } from '@/components/ui/badge';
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

const ACCOUNT_TYPES: AccountType[] = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];

const TYPE_TONE: Record<AccountType, 'default' | 'secondary' | 'warning' | 'success' | 'aurora'> = {
  ASSET: 'default',
  LIABILITY: 'warning',
  EQUITY: 'aurora',
  REVENUE: 'success',
  EXPENSE: 'secondary',
};

interface AccountForm {
  code: string;
  name: string;
  type: AccountType;
  parentId: string;
  description: string;
  isActive: boolean;
}

const emptyForm = (): AccountForm => ({
  code: '',
  name: '',
  type: 'ASSET',
  parentId: '',
  description: '',
  isActive: true,
});

export function AccountsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form, setForm] = useState<AccountForm>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null);

  const listQuery = useQuery({
    queryKey: ['accounts', { page, search, typeFilter }],
    queryFn: () =>
      accountsApi.list({
        page,
        limit: 20,
        search: search || undefined,
        type: (typeFilter || undefined) as AccountType | undefined,
      }),
  });

  const optionsQuery = useQuery({
    queryKey: ['accounts', 'options'],
    queryFn: () => accountsApi.list({ limit: 100 }),
  });

  const rows = listQuery.data?.data ?? [];
  const meta = listQuery.data?.meta;
  const parentOptions = (optionsQuery.data?.data ?? [])
    .filter((account) => account.id !== editing?.id)
    .map((account) => ({ value: account.id, label: `${account.code} · ${account.name}` }));

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        type: form.type,
        parentId: form.parentId || null,
        description: form.description.trim() || null,
        isActive: form.isActive,
      };
      return editing ? accountsApi.update(editing.id, payload) : accountsApi.create(payload);
    },
    onSuccess: () => {
      toast.success(editing ? 'Account updated.' : 'Account created.');
      void queryClient.invalidateQueries({ queryKey: ['accounts'] });
      setDialogOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => accountsApi.remove(id),
    onSuccess: () => {
      toast.success('Account deleted.');
      void queryClient.invalidateQueries({ queryKey: ['accounts'] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error(toMessage(error));
      setDeleteTarget(null);
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (account: Account) => {
    setEditing(account);
    setForm({
      code: account.code,
      name: account.name,
      type: account.type,
      parentId: account.parentId ?? '',
      description: account.description ?? '',
      isActive: account.isActive,
    });
    setDialogOpen(true);
  };

  const columns: Column<Account>[] = [
    { key: 'code', header: 'Code', render: (row) => <span className="font-mono text-xs">{row.code}</span> },
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
    {
      key: 'type',
      header: 'Type',
      render: (row) => <Badge variant={TYPE_TONE[row.type]}>{row.type}</Badge>,
    },
    { key: 'parent', header: 'Parent', render: (row) => row.parent?.name ?? '—' },
    {
      key: 'isActive',
      header: 'Active',
      render: (row) =>
        row.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="outline">Inactive</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (row) => (
        <div className="flex justify-end gap-1">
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
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Chart of accounts</h2>
        <p className="mt-1 text-sm text-muted-foreground">The ledger accounts used across your workspace.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search by code or name…"
          className="max-w-xs"
        />
        <SelectField
          value={typeFilter}
          onChange={(value) => {
            setTypeFilter(value);
            setPage(1);
          }}
          options={ACCOUNT_TYPES.map((type) => ({ value: type, label: type }))}
          placeholder="All types"
        />
      </div>

      <Panel
        title="Accounts"
        description={`${meta?.total ?? rows.length} accounts`}
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New account
          </Button>
        }
      >
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={listQuery.isPending}
          emptyMessage="No accounts found."
          page={page}
          limit={20}
          total={meta?.total ?? rows.length}
          onPageChange={setPage}
        />
      </Panel>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit account' : 'New account'}</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              saveMutation.mutate();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Code" htmlFor="account-code">
                <Input
                  id="account-code"
                  value={form.code}
                  onChange={(event) => setForm({ ...form, code: event.target.value })}
                  required
                />
              </FormField>
              <FormField label="Name" htmlFor="account-name">
                <Input
                  id="account-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                />
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Type" htmlFor="account-type">
                <SelectField
                  id="account-type"
                  value={form.type}
                  onChange={(value) => setForm({ ...form, type: value as AccountType })}
                  options={ACCOUNT_TYPES.map((type) => ({ value: type, label: type }))}
                  placeholder="Select type…"
                />
              </FormField>
              <FormField label="Parent account" htmlFor="account-parent">
                <SelectField
                  id="account-parent"
                  value={form.parentId}
                  onChange={(value) => setForm({ ...form, parentId: value })}
                  options={parentOptions}
                  placeholder="None"
                />
              </FormField>
            </div>
            <FormField label="Description" htmlFor="account-description">
              <Textarea
                id="account-description"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </FormField>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                className="h-4 w-4 rounded border-input"
              />
              Active
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete account"
        description={`Delete “${deleteTarget?.name ?? ''}”? This cannot be undone.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
