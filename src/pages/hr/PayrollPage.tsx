import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Banknote, CheckCircle2, Eye, Play, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  payrollApi,
  type PayrollInput,
  type PayrollRun,
  type PayrollStatus,
  type PayslipStatus,
} from '@/lib/api/hr';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { FormField } from '@/components/common/FormField';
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
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PAID', label: 'Paid' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const statusVariant: Record<PayrollStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  PROCESSING: 'warning',
  APPROVED: 'default',
  PAID: 'success',
  CANCELLED: 'destructive',
};

const payslipVariant: Record<PayslipStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  PAID: 'success',
};

const formSchema = z.object({
  periodStart: z.string().min(1, 'Period start is required.'),
  periodEnd: z.string().min(1, 'Period end is required.'),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  periodStart: '',
  periodEnd: '',
  notes: '',
};

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

export function PayrollPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PayrollStatus | ''>('');
  const [formOpen, setFormOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const list = useQuery({
    queryKey: ['payroll-runs', { page, limit, search, status }],
    queryFn: () =>
      payrollApi.list({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const viewQuery = useQuery({
    queryKey: ['payroll-runs', viewId],
    queryFn: () => payrollApi.get(viewId as string),
    enabled: Boolean(viewId),
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['payroll-runs'] });

  const createMutation = useMutation({
    mutationFn: (payload: PayrollInput) => payrollApi.create(payload),
    onSuccess: () => {
      toast.success('Payroll run created.');
      invalidate();
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'generate' | 'approve' | 'pay' }) => {
      if (action === 'generate') return payrollApi.generate(id);
      if (action === 'approve') return payrollApi.approve(id);
      return payrollApi.pay(id);
    },
    onSuccess: () => {
      toast.success('Payroll run updated.');
      invalidate();
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: PayrollInput = {
      periodStart: values.periodStart,
      periodEnd: values.periodEnd,
      notes: values.notes || undefined,
    };
    createMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;
  const run = viewQuery.data?.data;
  const payslips = run?.payslips ?? [];

  const columns: Column<PayrollRun>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'periodStart', header: 'Period start', render: (row) => row.periodStart.slice(0, 10) },
    { key: 'periodEnd', header: 'Period end', render: (row) => row.periodEnd.slice(0, 10) },
    { key: 'grossTotal', header: 'Gross', render: (row) => money(row.grossTotal) },
    { key: 'netTotal', header: 'Net', render: (row) => money(row.netTotal) },
    { key: 'payslips', header: 'Payslips', render: (row) => String(row._count?.payslips ?? 0) },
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
          <Button variant="ghost" size="icon" onClick={() => setViewId(row.id)} aria-label="View payslips">
            <Eye className="h-4 w-4" />
          </Button>
          {row.status === 'DRAFT' && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => actionMutation.mutate({ id: row.id, action: 'generate' })}
              disabled={actionMutation.isPending}
              aria-label="Generate payslips"
            >
              <Play className="h-4 w-4" />
            </Button>
          )}
          {row.status === 'PROCESSING' && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => actionMutation.mutate({ id: row.id, action: 'approve' })}
              disabled={actionMutation.isPending}
              aria-label="Approve payroll run"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </Button>
          )}
          {row.status === 'APPROVED' && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => actionMutation.mutate({ id: row.id, action: 'pay' })}
              disabled={actionMutation.isPending}
              aria-label="Pay payroll run"
            >
              <Banknote className="h-4 w-4 text-emerald-600" />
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
          <h2 className="text-2xl font-semibold tracking-tight">Payroll</h2>
          <p className="mt-1 text-sm text-muted-foreground">Payroll runs, approvals, and payouts.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New payroll run
        </Button>
      </div>

      <Panel
        title="Payroll runs"
        description={meta ? `${meta.total} run${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search payroll runs…"
              className="pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as PayrollStatus | '');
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
          emptyMessage="No payroll runs yet. Create your first run."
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
            <DialogTitle>New payroll run</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="Period start" htmlFor="periodStart" error={form.formState.errors.periodStart?.message}>
              <Input id="periodStart" type="date" {...form.register('periodStart')} />
            </FormField>
            <FormField label="Period end" htmlFor="periodEnd" error={form.formState.errors.periodEnd?.message}>
              <Input id="periodEnd" type="date" {...form.register('periodEnd')} />
            </FormField>
            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Create payroll run
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(viewId)}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{run ? `Payslips — ${run.number}` : 'Payslips'}</DialogTitle>
          </DialogHeader>
          {viewQuery.isError ? (
            <p className="mt-2 text-sm text-destructive">{toMessage(viewQuery.error)}</p>
          ) : viewQuery.isPending ? (
            <p className="mt-2 text-sm text-muted-foreground">Loading payslips…</p>
          ) : payslips.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No payslips generated yet.</p>
          ) : (
            <div className="mt-2 overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[440px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Employee
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Gross
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Deductions
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Net
                    </th>
                    <th className="whitespace-nowrap px-3 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {payslips.map((payslip) => (
                    <tr key={payslip.id} className="border-b border-border/60 last:border-0">
                      <td className="px-3 py-2.5">
                        {`${payslip.employee.firstName} ${payslip.employee.lastName}`}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{money(payslip.grossPay)}</td>
                      <td className="px-3 py-2.5 tabular-nums">{money(payslip.deductions)}</td>
                      <td className="px-3 py-2.5 font-medium tabular-nums">{money(payslip.netPay)}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant={payslipVariant[payslip.status]}>{payslip.status.toLowerCase()}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
