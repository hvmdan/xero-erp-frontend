import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  employeesApi,
  leaveApi,
  type LeaveInput,
  type LeaveRequest,
  type LeaveType,
  type RequestStatus,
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

const TYPE_OPTIONS = [
  { value: 'ANNUAL', label: 'Annual' },
  { value: 'SICK', label: 'Sick' },
  { value: 'UNPAID', label: 'Unpaid' },
  { value: 'MATERNITY', label: 'Maternity' },
  { value: 'PATERNITY', label: 'Paternity' },
  { value: 'OTHER', label: 'Other' },
];

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const statusVariant: Record<RequestStatus, BadgeProps['variant']> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  CANCELLED: 'secondary',
};

const formSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required.'),
  type: z.enum(['ANNUAL', 'SICK', 'UNPAID', 'MATERNITY', 'PATERNITY', 'OTHER']),
  startDate: z.string().min(1, 'Start date is required.'),
  endDate: z.string().min(1, 'End date is required.'),
  days: z.string().optional(),
  reason: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  employeeId: '',
  type: 'ANNUAL',
  startDate: '',
  endDate: '',
  days: '',
  reason: '',
};

export function LeavePage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<RequestStatus | ''>('');
  const [type, setType] = useState<LeaveType | ''>('');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LeaveRequest | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const employees = useQuery({
    queryKey: ['employees', 'options'],
    queryFn: () => employeesApi.list({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['leave', { page, limit, search, status, type }],
    queryFn: () =>
      leaveApi.list({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
        type: type || undefined,
      }),
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['leave'] });

  const createMutation = useMutation({
    mutationFn: (payload: LeaveInput) => leaveApi.create(payload),
    onSuccess: () => {
      toast.success('Leave request created.');
      invalidate();
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => leaveApi.approve(id),
    onSuccess: () => {
      toast.success('Leave request approved.');
      invalidate();
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => leaveApi.reject(id),
    onSuccess: () => {
      toast.success('Leave request rejected.');
      invalidate();
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => leaveApi.remove(id),
    onSuccess: () => {
      toast.success('Leave request deleted.');
      invalidate();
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
    const payload: LeaveInput = {
      employeeId: values.employeeId,
      type: values.type,
      startDate: values.startDate,
      endDate: values.endDate,
      days: values.days ? Number(values.days) : undefined,
      reason: values.reason || undefined,
    };
    createMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<LeaveRequest>[] = [
    {
      key: 'employee',
      header: 'Employee',
      render: (row) => `${row.employee.firstName} ${row.employee.lastName}`,
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) => <Badge variant="outline">{row.type.toLowerCase()}</Badge>,
    },
    { key: 'startDate', header: 'Start date', render: (row) => row.startDate.slice(0, 10) },
    { key: 'endDate', header: 'End date', render: (row) => row.endDate.slice(0, 10) },
    { key: 'days', header: 'Days', render: (row) => String(Number(row.days)) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-32 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.status === 'PENDING' && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => approveMutation.mutate(row.id)}
                disabled={approveMutation.isPending}
                aria-label="Approve leave request"
              >
                <Check className="h-4 w-4 text-emerald-600" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => rejectMutation.mutate(row.id)}
                disabled={rejectMutation.isPending}
                aria-label="Reject leave request"
              >
                <X className="h-4 w-4 text-destructive" />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleteTarget(row)}
            aria-label="Delete leave request"
          >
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
          <h2 className="text-2xl font-semibold tracking-tight">Leave</h2>
          <p className="mt-1 text-sm text-muted-foreground">Employee leave requests and approvals.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New request
        </Button>
      </div>

      <Panel
        title="Leave requests"
        description={meta ? `${meta.total} request${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search leave requests…"
              className="pl-9"
            />
          </div>
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value as LeaveType | '');
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-card/60 px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All types</option>
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as RequestStatus | '');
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
          emptyMessage="No leave requests yet. Create the first request."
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
            <DialogTitle>New leave request</DialogTitle>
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
            <FormField label="Type" htmlFor="type">
              <SelectField
                id="type"
                value={form.watch('type')}
                onChange={(value) => form.setValue('type', value as FormValues['type'])}
                options={TYPE_OPTIONS}
              />
            </FormField>
            <FormField label="Days" htmlFor="days">
              <Input id="days" type="number" step="0.5" min="0" {...form.register('days')} />
            </FormField>
            <FormField label="Start date" htmlFor="startDate" error={form.formState.errors.startDate?.message}>
              <Input id="startDate" type="date" {...form.register('startDate')} />
            </FormField>
            <FormField label="End date" htmlFor="endDate" error={form.formState.errors.endDate?.message}>
              <Input id="endDate" type="date" {...form.register('endDate')} />
            </FormField>
            <FormField label="Reason" htmlFor="reason" className="sm:col-span-2">
              <Textarea id="reason" {...form.register('reason')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Create request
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
        title="Delete leave request"
        description="This will permanently delete this leave request."
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
