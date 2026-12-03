import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createWarehouse,
  deleteWarehouse,
  listWarehouses,
  updateWarehouse,
  type Warehouse,
  type WarehouseInput,
} from '@/lib/api/inventory';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const statusVariant: Record<'active' | 'inactive', BadgeProps['variant']> = {
  active: 'success',
  inactive: 'secondary',
};

const formSchema = z.object({
  code: z.string().min(1, 'Code is required.'),
  name: z.string().min(1, 'Name is required.'),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  code: '',
  name: '',
  isActive: true,
};

export function WarehousesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const list = useQuery({
    queryKey: ['warehouses', { page, limit, search }],
    queryFn: () => listWarehouses({ page, limit, search: search || undefined }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: WarehouseInput) =>
      editing ? updateWarehouse(editing.id, payload) : createWarehouse(payload),
    onSuccess: () => {
      toast.success(editing ? 'Warehouse updated.' : 'Warehouse created.');
      void queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteWarehouse(id),
    onSuccess: () => {
      toast.success('Warehouse deleted.');
      void queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: Warehouse) => {
    setEditing(row);
    form.reset({
      code: row.code,
      name: row.name,
      isActive: row.isActive,
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: WarehouseInput = {
      code: values.code,
      name: values.name,
      isActive: values.isActive,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Warehouse>[] = [
    { key: 'code', header: 'Code', render: (row) => <span className="font-mono text-xs">{row.code}</span> },
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (row) =>
        row.isActive ? (
          <Badge variant={statusVariant.active}>Active</Badge>
        ) : (
          <Badge variant={statusVariant.inactive}>Inactive</Badge>
        ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit warehouse">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete warehouse">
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
          <h2 className="text-2xl font-semibold tracking-tight">Warehouses</h2>
          <p className="mt-1 text-sm text-muted-foreground">Manage the locations where stock is held.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New warehouse
        </Button>
      </div>

      <Panel
        title="Warehouse locations"
        description={meta ? `${meta.total} warehouse${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search warehouses…"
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
          emptyMessage="No warehouses yet. Add your first warehouse location."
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
            <DialogTitle>{editing ? 'Edit warehouse' : 'New warehouse'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4">
            <FormField label="Code" htmlFor="code" error={form.formState.errors.code?.message}>
              <Input id="code" {...form.register('code')} />
            </FormField>
            <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message}>
              <Input id="name" {...form.register('name')} />
            </FormField>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 rounded border-input" {...form.register('isActive')} />
              Active
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create warehouse'}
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
        title="Delete warehouse"
        description={`This will permanently delete “${deleteTarget?.name ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
