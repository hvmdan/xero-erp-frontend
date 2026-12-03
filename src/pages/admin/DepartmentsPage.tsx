import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { departmentsApi, type Department, type DepartmentInput } from '@/lib/api/admin';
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

const formSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  code: z.string().optional(),
  description: z.string().optional(),
  parentId: z.string().optional(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: '',
  code: '',
  description: '',
  parentId: '',
  isActive: true,
};

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const optionsQuery = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: () => departmentsApi.list({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['departments', { page, limit }],
    queryFn: () => departmentsApi.list({ page, limit }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: DepartmentInput) =>
      editing ? departmentsApi.update(editing.id, payload) : departmentsApi.create(payload),
    onSuccess: () => {
      toast.success(editing ? 'Department updated.' : 'Department created.');
      void queryClient.invalidateQueries({ queryKey: ['departments'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => departmentsApi.remove(id),
    onSuccess: () => {
      toast.success('Department deleted.');
      void queryClient.invalidateQueries({ queryKey: ['departments'] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error(toMessage(error));
      setDeleteTarget(null);
    },
  });

  const allDepartments = optionsQuery.data?.data ?? [];
  const parentById = new Map(allDepartments.map((item) => [item.id, item]));
  const parentOptions = allDepartments
    .filter((item) => item.id !== editing?.id)
    .map((item) => ({ value: item.id, label: item.name }));

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: Department) => {
    setEditing(row);
    form.reset({
      name: row.name,
      code: row.code ?? '',
      description: row.description ?? '',
      parentId: row.parentId ?? '',
      isActive: row.isActive,
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: DepartmentInput = {
      name: values.name,
      code: values.code || undefined,
      description: values.description || undefined,
      parentId: values.parentId || null,
      isActive: values.isActive,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Department>[] = [
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
    { key: 'code', header: 'Code', render: (row) => <span className="font-mono text-xs">{row.code ?? '—'}</span> },
    {
      key: 'parent',
      header: 'Parent',
      render: (row) =>
        row.parentId ? (parentById.get(row.parentId)?.name ?? row.parent?.name ?? '—') : '—',
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) =>
        row.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="secondary">Inactive</Badge>,
    },
    {
      key: 'children',
      header: 'Children',
      className: 'text-right',
      render: (row) => <span className="tabular-nums">{row._count?.children ?? 0}</span>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-40 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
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
          <h2 className="text-2xl font-semibold tracking-tight">Departments</h2>
          <p className="mt-1 text-sm text-muted-foreground">Organise your teams into departments.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New department
        </Button>
      </div>

      <Panel
        title="Departments"
        description={meta ? `${meta.total} department${meta.total === 1 ? '' : 's'}` : undefined}
      >
        {list.isError && <p className="mb-3 text-sm text-destructive">{toMessage(list.error)}</p>}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={list.isPending}
          emptyMessage="No departments yet. Create your first department."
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
            <DialogTitle>{editing ? 'Edit department' : 'New department'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4">
            <FormField label="Name" htmlFor="department-name" error={form.formState.errors.name?.message}>
              <Input id="department-name" {...form.register('name')} />
            </FormField>
            <FormField label="Code" htmlFor="department-code">
              <Input id="department-code" {...form.register('code')} />
            </FormField>
            <FormField label="Parent department" htmlFor="department-parent">
              <SelectField
                id="department-parent"
                value={form.watch('parentId') ?? ''}
                onChange={(value) => form.setValue('parentId', value)}
                options={parentOptions}
                placeholder="No parent"
              />
            </FormField>
            <FormField label="Description" htmlFor="department-description">
              <Textarea id="department-description" {...form.register('description')} />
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
                {editing ? 'Save changes' : 'Create department'}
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
        title="Delete department"
        description={`This will permanently delete “${deleteTarget?.name ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
