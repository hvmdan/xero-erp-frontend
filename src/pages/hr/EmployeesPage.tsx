import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  employeesApi,
  type Employee,
  type EmployeeInput,
  type EmployeeStatus,
} from '@/lib/api/hr';
import { departmentsApi } from '@/lib/api/admin';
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

const EMPLOYMENT_TYPE_OPTIONS = [
  { value: 'FULL_TIME', label: 'Full time' },
  { value: 'PART_TIME', label: 'Part time' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'INTERN', label: 'Intern' },
];

const STATUS_OPTIONS = [
  { value: 'PROBATION', label: 'Probation' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ON_LEAVE', label: 'On leave' },
  { value: 'TERMINATED', label: 'Terminated' },
];

const statusVariant: Record<EmployeeStatus, BadgeProps['variant']> = {
  PROBATION: 'warning',
  ACTIVE: 'success',
  ON_LEAVE: 'secondary',
  TERMINATED: 'destructive',
};

const formSchema = z.object({
  employeeNumber: z.string().min(1, 'Employee number is required.'),
  firstName: z.string().min(1, 'First name is required.'),
  lastName: z.string().min(1, 'Last name is required.'),
  email: z.string().optional(),
  phone: z.string().optional(),
  departmentId: z.string().optional(),
  position: z.string().optional(),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']),
  status: z.enum(['PROBATION', 'ACTIVE', 'ON_LEAVE', 'TERMINATED']),
  hireDate: z.string().optional(),
  terminationDate: z.string().optional(),
  salary: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  employeeNumber: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  departmentId: '',
  position: '',
  employmentType: 'FULL_TIME',
  status: 'ACTIVE',
  hireDate: '',
  terminationDate: '',
  salary: '0',
  notes: '',
};

const toDateInput = (value: string | null) => (value ? value.slice(0, 10) : '');

export function EmployeesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const initialSearch = useInitialSearch();
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState<EmployeeStatus | ''>('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const departments = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: () => departmentsApi.list({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['employees', { page, limit, search, status }],
    queryFn: () =>
      employeesApi.list({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: EmployeeInput) =>
      editing ? employeesApi.update(editing.id, payload) : employeesApi.create(payload),
    onSuccess: () => {
      toast.success(editing ? 'Employee updated.' : 'Employee created.');
      void queryClient.invalidateQueries({ queryKey: ['employees'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => employeesApi.remove(id),
    onSuccess: () => {
      toast.success('Employee deleted.');
      void queryClient.invalidateQueries({ queryKey: ['employees'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const departmentOptions = (departments.data?.data ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: Employee) => {
    setEditing(row);
    form.reset({
      employeeNumber: row.employeeNumber,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email ?? '',
      phone: row.phone ?? '',
      departmentId: row.departmentId ?? '',
      position: row.position ?? '',
      employmentType: row.employmentType,
      status: row.status,
      hireDate: toDateInput(row.hireDate),
      terminationDate: toDateInput(row.terminationDate),
      salary: String(row.salary),
      notes: row.notes ?? '',
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: EmployeeInput = {
      employeeNumber: values.employeeNumber,
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email || undefined,
      phone: values.phone || undefined,
      departmentId: values.departmentId || undefined,
      position: values.position || undefined,
      employmentType: values.employmentType,
      status: values.status,
      hireDate: values.hireDate || undefined,
      terminationDate: values.terminationDate || undefined,
      salary: values.salary ? Number(values.salary) : 0,
      notes: values.notes || undefined,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Employee>[] = [
    {
      key: 'employeeNumber',
      header: 'Employee #',
      render: (row) => <span className="font-mono text-xs">{row.employeeNumber}</span>,
    },
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{`${row.firstName} ${row.lastName}`}</p>
          {row.position && <p className="truncate text-xs text-muted-foreground">{row.position}</p>}
        </div>
      ),
    },
    { key: 'email', header: 'Email', render: (row) => row.email ?? '—' },
    { key: 'position', header: 'Position', render: (row) => row.position ?? '—' },
    { key: 'department', header: 'Department', render: (row) => row.department?.name ?? '—' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase().replace(/_/g, ' ')}</Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit employee">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete employee">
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
          <h2 className="text-2xl font-semibold tracking-tight">Employees</h2>
          <p className="mt-1 text-sm text-muted-foreground">Your workforce directory and records.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New employee
        </Button>
      </div>

      <Panel
        title="Employee directory"
        description={meta ? `${meta.total} employee${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search employees…"
              className="pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as EmployeeStatus | '');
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
          emptyMessage="No employees yet. Add your first team member."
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
            <DialogTitle>{editing ? 'Edit employee' : 'New employee'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField
              label="Employee number"
              htmlFor="employeeNumber"
              error={form.formState.errors.employeeNumber?.message}
            >
              <Input id="employeeNumber" {...form.register('employeeNumber')} />
            </FormField>
            <FormField label="Position" htmlFor="position">
              <Input id="position" {...form.register('position')} />
            </FormField>
            <FormField label="First name" htmlFor="firstName" error={form.formState.errors.firstName?.message}>
              <Input id="firstName" {...form.register('firstName')} />
            </FormField>
            <FormField label="Last name" htmlFor="lastName" error={form.formState.errors.lastName?.message}>
              <Input id="lastName" {...form.register('lastName')} />
            </FormField>
            <FormField label="Email" htmlFor="email">
              <Input id="email" type="email" {...form.register('email')} />
            </FormField>
            <FormField label="Phone" htmlFor="phone">
              <Input id="phone" {...form.register('phone')} />
            </FormField>
            <FormField label="Department" htmlFor="departmentId">
              <SelectField
                id="departmentId"
                value={form.watch('departmentId') ?? ''}
                onChange={(value) => form.setValue('departmentId', value)}
                options={departmentOptions}
                placeholder="No department"
              />
            </FormField>
            <FormField label="Employment type" htmlFor="employmentType">
              <SelectField
                id="employmentType"
                value={form.watch('employmentType')}
                onChange={(value) => form.setValue('employmentType', value as FormValues['employmentType'])}
                options={EMPLOYMENT_TYPE_OPTIONS}
              />
            </FormField>
            <FormField label="Status" htmlFor="status">
              <SelectField
                id="status"
                value={form.watch('status')}
                onChange={(value) => form.setValue('status', value as FormValues['status'])}
                options={STATUS_OPTIONS}
              />
            </FormField>
            <FormField label="Salary" htmlFor="salary">
              <Input id="salary" type="number" step="0.01" min="0" {...form.register('salary')} />
            </FormField>
            <FormField label="Hire date" htmlFor="hireDate">
              <Input id="hireDate" type="date" {...form.register('hireDate')} />
            </FormField>
            <FormField label="Termination date" htmlFor="terminationDate">
              <Input id="terminationDate" type="date" {...form.register('terminationDate')} />
            </FormField>
            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create employee'}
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
        title="Delete employee"
        description={`This will permanently delete “${deleteTarget ? `${deleteTarget.firstName} ${deleteTarget.lastName}` : ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
