import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createUnit,
  deleteUnit,
  listUnits,
  updateUnit,
  type UnitInput,
  type UnitOfMeasure,
} from '@/lib/api/catalog';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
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
  name: z.string().min(1, 'Name is required.'),
  code: z.string().min(1, 'Code is required.'),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: '',
  code: '',
};

export function UnitsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UnitOfMeasure | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UnitOfMeasure | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const list = useQuery({
    queryKey: ['units', { page, limit, search }],
    queryFn: () => listUnits({ page, limit, search: search || undefined }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: UnitInput) => (editing ? updateUnit(editing.id, payload) : createUnit(payload)),
    onSuccess: () => {
      toast.success(editing ? 'Unit updated.' : 'Unit created.');
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteUnit(id),
    onSuccess: () => {
      toast.success('Unit deleted.');
      void queryClient.invalidateQueries({ queryKey: ['units'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: UnitOfMeasure) => {
    setEditing(row);
    form.reset({
      name: row.name,
      code: row.code,
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: UnitInput = {
      name: values.name,
      code: values.code,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<UnitOfMeasure>[] = [
    { key: 'code', header: 'Code', render: (row) => <span className="font-mono text-xs">{row.code}</span> },
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
    { key: 'products', header: 'Products', render: (row) => row._count?.products ?? 0 },
    {
      key: 'actions',
      header: '',
      className: 'w-24 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit unit">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete unit">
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
          <h2 className="text-2xl font-semibold tracking-tight">Units of Measure</h2>
          <p className="mt-1 text-sm text-muted-foreground">Define how products are counted and sold.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New unit
        </Button>
      </div>

      <Panel
        title="Units of measure"
        description={meta ? `${meta.total} unit${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search units…"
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
          emptyMessage="No units yet. Add your first unit of measure."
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
            <DialogTitle>{editing ? 'Edit unit' : 'New unit'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4">
            <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message}>
              <Input id="name" {...form.register('name')} />
            </FormField>
            <FormField label="Code" htmlFor="code" error={form.formState.errors.code?.message}>
              <Input id="code" {...form.register('code')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create unit'}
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
        title="Delete unit"
        description={`This will permanently delete “${deleteTarget?.name ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
