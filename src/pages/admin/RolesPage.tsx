import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  rolesApi,
  type Permission,
  type Role,
  type RoleInput,
} from '@/lib/api/admin';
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
  name: z.string().min(1, 'Name is required.'),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: '',
  description: '',
};

export function RolesPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [selectedNames, setSelectedNames] = useState<string[]>([]);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const list = useQuery({
    queryKey: ['roles'],
    queryFn: () => rolesApi.list(),
  });

  const permissionsQuery = useQuery({
    queryKey: ['roles', 'permissions'],
    queryFn: () => rolesApi.listPermissions(),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: RoleInput) =>
      editing ? rolesApi.update(editing.id, payload) : rolesApi.create(payload),
    onSuccess: () => {
      toast.success(editing ? 'Role updated.' : 'Role created.');
      void queryClient.invalidateQueries({ queryKey: ['roles'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => rolesApi.remove(id),
    onSuccess: () => {
      toast.success('Role deleted.');
      void queryClient.invalidateQueries({ queryKey: ['roles'] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error(toMessage(error));
      setDeleteTarget(null);
    },
  });

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of permissionsQuery.data?.data ?? []) {
      const bucket = groups.get(permission.resource) ?? [];
      bucket.push(permission);
      groups.set(permission.resource, bucket);
    }
    return Array.from(groups.entries());
  }, [permissionsQuery.data]);

  const togglePermission = (name: string) =>
    setSelectedNames((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name],
    );

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setSelectedNames([]);
    setFormOpen(true);
  };

  const openEdit = (role: Role) => {
    setEditing(role);
    form.reset({ name: role.name, description: role.description ?? '' });
    setSelectedNames(role.permissions.map((permission) => permission.name));
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: RoleInput = {
      name: values.name,
      description: values.description || undefined,
      permissions: selectedNames,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];

  const columns: Column<Role>[] = [
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
    { key: 'description', header: 'Description', render: (row) => row.description ?? '—' },
    {
      key: 'isSystem',
      header: 'Type',
      render: (row) =>
        row.isSystem ? <Badge variant="secondary">System</Badge> : <Badge variant="outline">Custom</Badge>,
    },
    {
      key: 'users',
      header: 'Users',
      className: 'text-right',
      render: (row) => <span className="tabular-nums">{row._count?.users ?? 0}</span>,
    },
    {
      key: 'permissions',
      header: 'Permissions',
      className: 'text-right',
      render: (row) => <span className="tabular-nums">{row.permissions?.length ?? 0}</span>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-40 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => openEdit(row)} disabled={row.isSystem}>
            Edit
          </Button>
          {!row.isSystem && (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={() => setDeleteTarget(row)}
            >
              Delete
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Roles &amp; Permissions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Control what members of your workspace are allowed to do.
          </p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New role
        </Button>
      </div>

      <Panel
        title="Roles"
        description={list.data ? `${rows.length} role${rows.length === 1 ? '' : 's'}` : undefined}
      >
        {list.isError && <p className="mb-3 text-sm text-destructive">{toMessage(list.error)}</p>}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={list.isPending}
          emptyMessage="No roles yet. Create your first role."
          page={1}
          limit={rows.length || 1}
          total={rows.length}
          onPageChange={() => undefined}
        />
      </Panel>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit role' : 'New role'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4">
            <FormField label="Name" htmlFor="role-name" error={form.formState.errors.name?.message}>
              <Input id="role-name" {...form.register('name')} />
            </FormField>
            <FormField label="Description" htmlFor="role-description">
              <Input id="role-description" {...form.register('description')} />
            </FormField>

            <div>
              <p className="mb-2 text-sm font-medium">Permissions</p>
              {permissionsQuery.isError && (
                <p className="mb-2 text-sm text-destructive">{toMessage(permissionsQuery.error)}</p>
              )}
              {permissionsQuery.isPending ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : (
                <div className="max-h-72 space-y-4 overflow-y-auto rounded-lg border border-border p-4">
                  {groupedPermissions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No permissions available.</p>
                  ) : (
                    groupedPermissions.map(([resource, items]) => (
                      <div key={resource}>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {resource}
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {items.map((permission) => (
                            <label key={permission.id} className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-input"
                                checked={selectedNames.includes(permission.name)}
                                onChange={() => togglePermission(permission.name)}
                              />
                              <span className="font-mono text-xs">{permission.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create role'}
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
        title="Delete role"
        description={`This will permanently delete “${deleteTarget?.name ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
