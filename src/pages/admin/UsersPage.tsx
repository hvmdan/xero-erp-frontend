import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  departmentsApi,
  rolesApi,
  usersApi,
  type AdminUser,
  type CreateUserInput,
  type UpdateUserInput,
  type UserStatus,
} from '@/lib/api/admin';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField, SelectField } from '@/components/common/FormField';
import { Panel } from '@/components/dashboard/Panel';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const STATUS_OPTIONS: { value: UserStatus; label: string }[] = [
  { value: 'INVITED', label: 'Invited' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

const statusVariant: Record<UserStatus, BadgeProps['variant']> = {
  INVITED: 'warning',
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  SUSPENDED: 'destructive',
};

const formSchema = z.object({
  email: z.string().min(1, 'Email is required.').email('Enter a valid email address.'),
  password: z.string().optional(),
  firstName: z.string().min(1, 'First name is required.'),
  lastName: z.string().min(1, 'Last name is required.'),
  phone: z.string().optional(),
  departmentId: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  email: '',
  password: '',
  firstName: '',
  lastName: '',
  phone: '',
  departmentId: '',
};

export function UsersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const rolesQuery = useQuery({
    queryKey: ['roles', 'options'],
    queryFn: () => rolesApi.list(),
  });
  const departmentsQuery = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: () => departmentsApi.list({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['users', { page, limit, search, status }],
    queryFn: () =>
      usersApi.list({
        page,
        limit,
        search: search || undefined,
        status: (status || undefined) as UserStatus | undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (values: FormValues) => {
      if (editing) {
        const payload: UpdateUserInput = {
          email: values.email,
          firstName: values.firstName,
          lastName: values.lastName,
          phone: values.phone || undefined,
          roleIds: selectedRoleIds,
          departmentId: values.departmentId || undefined,
        };
        return usersApi.update(editing.id, payload);
      }
      const payload: CreateUserInput = {
        email: values.email,
        password: values.password ?? '',
        firstName: values.firstName,
        lastName: values.lastName,
        phone: values.phone || undefined,
        roleIds: selectedRoleIds,
        departmentId: values.departmentId || undefined,
      };
      return usersApi.create(payload);
    },
    onSuccess: () => {
      toast.success(editing ? 'User updated.' : 'User created.');
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: UserStatus }) =>
      usersApi.setStatus(id, nextStatus),
    onSuccess: () => {
      toast.success('Status updated.');
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => usersApi.remove(id),
    onSuccess: () => {
      toast.success('User deleted.');
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error(toMessage(error));
      setDeleteTarget(null);
    },
  });

  const roleOptions = rolesQuery.data?.data ?? [];
  const departmentOptions = (departmentsQuery.data?.data ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const toggleRole = (id: string) =>
    setSelectedRoleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setSelectedRoleIds([]);
    setFormOpen(true);
  };

  const openEdit = (row: AdminUser) => {
    setEditing(row);
    form.reset({
      email: row.email,
      password: '',
      firstName: row.firstName,
      lastName: row.lastName,
      phone: row.phone ?? '',
      departmentId: row.departmentId ?? '',
    });
    setSelectedRoleIds(row.roles.map((role) => role.id));
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    if (!editing && (!values.password || values.password.length < 8)) {
      form.setError('password', { message: 'Minimum 8 characters.' });
      return;
    }
    saveMutation.mutate(values);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<AdminUser>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => <span className="font-medium">{`${row.firstName} ${row.lastName}`.trim()}</span>,
    },
    { key: 'email', header: 'Email', render: (row) => <span className="text-muted-foreground">{row.email}</span> },
    {
      key: 'roles',
      header: 'Roles',
      render: (row) =>
        row.roles.length === 0 ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {row.roles.map((role) => (
              <Badge key={role.id} variant="outline">
                {role.name}
              </Badge>
            ))}
          </div>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    {
      key: 'lastLoginAt',
      header: 'Last login',
      render: (row) => (row.lastLoginAt ? new Date(row.lastLoginAt).toLocaleString() : '—'),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-64 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
            Edit
          </Button>
          <select
            value={row.status}
            onChange={(event) =>
              statusMutation.mutate({ id: row.id, nextStatus: event.target.value as UserStatus })
            }
            className="h-9 rounded-lg border border-input bg-card/60 px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Change status"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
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
          <h2 className="text-2xl font-semibold tracking-tight">Users</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the people with access to your workspace.
          </p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New user
        </Button>
      </div>

      <Panel
        title="Users"
        description={meta ? `${meta.total} user${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search users…"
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
          emptyMessage="No users found."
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
            <DialogTitle>{editing ? 'Edit user' : 'New user'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField
              label="Email"
              htmlFor="user-email"
              error={form.formState.errors.email?.message}
              className="sm:col-span-2"
            >
              <Input id="user-email" type="email" {...form.register('email')} />
            </FormField>
            {!editing && (
              <FormField
                label="Password"
                htmlFor="user-password"
                error={form.formState.errors.password?.message}
                className="sm:col-span-2"
              >
                <Input id="user-password" type="password" {...form.register('password')} />
              </FormField>
            )}
            <FormField
              label="First name"
              htmlFor="user-first-name"
              error={form.formState.errors.firstName?.message}
            >
              <Input id="user-first-name" {...form.register('firstName')} />
            </FormField>
            <FormField
              label="Last name"
              htmlFor="user-last-name"
              error={form.formState.errors.lastName?.message}
            >
              <Input id="user-last-name" {...form.register('lastName')} />
            </FormField>
            <FormField label="Phone" htmlFor="user-phone">
              <Input id="user-phone" {...form.register('phone')} />
            </FormField>
            <FormField label="Department" htmlFor="user-department">
              <SelectField
                id="user-department"
                value={form.watch('departmentId') ?? ''}
                onChange={(value) => form.setValue('departmentId', value)}
                options={departmentOptions}
                placeholder="No department"
              />
            </FormField>
            <div className="sm:col-span-2">
              <p className="mb-2 text-sm font-medium">Roles</p>
              {rolesQuery.isError && (
                <p className="mb-2 text-sm text-destructive">{toMessage(rolesQuery.error)}</p>
              )}
              {rolesQuery.isPending ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : roleOptions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No roles available.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {roleOptions.map((role) => (
                    <label key={role.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-input"
                        checked={selectedRoleIds.includes(role.id)}
                        onChange={() => toggleRole(role.id)}
                      />
                      {role.name}
                    </label>
                  ))}
                </div>
              )}
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create user'}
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
        title="Delete user"
        description={`This will permanently delete “${deleteTarget ? `${deleteTarget.firstName} ${deleteTarget.lastName}` : ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
