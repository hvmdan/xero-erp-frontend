import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  attendanceApi,
  employeesApi,
  type Attendance,
  type AttendanceInput,
  type AttendanceStatus,
} from '@/lib/api/hr';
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
  { value: 'PRESENT', label: 'Present' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'LATE', label: 'Late' },
  { value: 'HALF_DAY', label: 'Half day' },
  { value: 'LEAVE', label: 'Leave' },
  { value: 'HOLIDAY', label: 'Holiday' },
];

const statusVariant: Record<AttendanceStatus, BadgeProps['variant']> = {
  PRESENT: 'success',
  ABSENT: 'destructive',
  LATE: 'warning',
  HALF_DAY: 'warning',
  LEAVE: 'secondary',
  HOLIDAY: 'default',
};

const formSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required.'),
  date: z.string().min(1, 'Date is required.'),
  checkIn: z.string().optional(),
  checkOut: z.string().optional(),
  hoursWorked: z.string().optional(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'LEAVE', 'HOLIDAY']),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  employeeId: '',
  date: '',
  checkIn: '',
  checkOut: '',
  hoursWorked: '',
  status: 'PRESENT',
  notes: '',
};

export function AttendancePage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Attendance | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const employees = useQuery({
    queryKey: ['employees', 'options'],
    queryFn: () => employeesApi.list({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['attendance', { page, limit, search, status }],
    queryFn: () =>
      attendanceApi.list({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: AttendanceInput) => attendanceApi.upsert(payload),
    onSuccess: () => {
      toast.success('Attendance recorded.');
      void queryClient.invalidateQueries({ queryKey: ['attendance'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => attendanceApi.remove(id),
    onSuccess: () => {
      toast.success('Attendance deleted.');
      void queryClient.invalidateQueries({ queryKey: ['attendance'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const employeeOptions = (employees.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.firstName} ${item.lastName}`,
  }));

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: AttendanceInput = {
      employeeId: values.employeeId,
      date: values.date,
      checkIn: values.checkIn || undefined,
      checkOut: values.checkOut || undefined,
      hoursWorked: values.hoursWorked ? Number(values.hoursWorked) : undefined,
      status: values.status,
      notes: values.notes || undefined,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Attendance>[] = [
    {
      key: 'employee',
      header: 'Employee',
      render: (row) => `${row.employee.firstName} ${row.employee.lastName}`,
    },
    { key: 'date', header: 'Date', render: (row) => row.date.slice(0, 10) },
    { key: 'checkIn', header: 'Check in', render: (row) => row.checkIn ?? '—' },
    { key: 'checkOut', header: 'Check out', render: (row) => row.checkOut ?? '—' },
    { key: 'hoursWorked', header: 'Hours', render: (row) => `${Number(row.hoursWorked)}h` },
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
      className: 'w-16 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete attendance">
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
          <h2 className="text-2xl font-semibold tracking-tight">Attendance</h2>
          <p className="mt-1 text-sm text-muted-foreground">Daily attendance and hours worked.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Record attendance
        </Button>
      </div>

      <Panel
        title="Attendance log"
        description={meta ? `${meta.total} record${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search attendance…"
              className="pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as AttendanceStatus | '');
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
          emptyMessage="No attendance records yet. Record the first entry."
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
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record attendance</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField
              label="Employee"
              htmlFor="employeeId"
              error={form.formState.errors.employeeId?.message}
              className="sm:col-span-2"
            >
              <SelectField
                id="employeeId"
                value={form.watch('employeeId') ?? ''}
                onChange={(value) => form.setValue('employeeId', value)}
                options={employeeOptions}
                placeholder="Select employee"
              />
            </FormField>
            <FormField label="Date" htmlFor="date" error={form.formState.errors.date?.message}>
              <Input id="date" type="date" {...form.register('date')} />
            </FormField>
            <FormField label="Status" htmlFor="status">
              <SelectField
                id="status"
                value={form.watch('status')}
                onChange={(value) => form.setValue('status', value as FormValues['status'])}
                options={STATUS_OPTIONS}
              />
            </FormField>
            <FormField label="Check in" htmlFor="checkIn">
              <Input id="checkIn" {...form.register('checkIn')} />
            </FormField>
            <FormField label="Check out" htmlFor="checkOut">
              <Input id="checkOut" {...form.register('checkOut')} />
            </FormField>
            <FormField label="Hours worked" htmlFor="hoursWorked">
              <Input id="hoursWorked" type="number" step="0.5" min="0" {...form.register('hoursWorked')} />
            </FormField>
            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                Record attendance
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
        title="Delete attendance"
        description="This will permanently delete this attendance record."
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
