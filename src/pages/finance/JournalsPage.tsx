import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ban, CheckCircle2, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  accountsApi,
  journalsApi,
  type JournalEntry,
  type JournalInput,
  type JournalLineInput,
  type JournalQuery,
  type JournalStatus,
} from '@/lib/api/finance';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField, SelectField } from '@/components/common/FormField';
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

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'VOID', label: 'Void' },
];

const statusVariant: Record<JournalStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  POSTED: 'success',
  VOID: 'secondary',
};

const money = (value: string | number) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

const formatDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString() : '—';

const lineSchema = z.object({
  accountId: z.string().min(1, 'Account is required.'),
  debit: z.string().optional(),
  credit: z.string().optional(),
  description: z.string().optional(),
});

const formSchema = z.object({
  entryDate: z.string().min(1, 'Date is required.'),
  memo: z.string().optional(),
  reference: z.string().optional(),
  lines: z.array(lineSchema).min(1, 'Add at least one line.'),
});

type FormValues = z.infer<typeof formSchema>;

const emptyLine = { accountId: '', debit: '0', credit: '0', description: '' };

const defaultValues: FormValues = {
  entryDate: new Date().toISOString().slice(0, 10),
  memo: '',
  reference: '',
  lines: [{ ...emptyLine }, { ...emptyLine }],
};

type ConfirmTarget = { action: 'post' | 'void'; entry: JournalEntry };

export function JournalsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'lines' });

  const accounts = useQuery({
    queryKey: ['accounts', 'options'],
    queryFn: () => accountsApi.list({ limit: 100 }),
  });

  const query: JournalQuery = {
    page,
    limit,
    search: search || undefined,
    status: (status || undefined) as JournalStatus | undefined,
  };

  const list = useQuery({
    queryKey: ['journals', query],
    queryFn: () => journalsApi.list(query),
  });

  const createMutation = useMutation({
    mutationFn: (payload: JournalInput) => journalsApi.create(payload),
    onSuccess: () => {
      toast.success('Journal entry created.');
      void queryClient.invalidateQueries({ queryKey: ['journals'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const postMutation = useMutation({
    mutationFn: (id: string) => journalsApi.post(id),
    onSuccess: () => {
      toast.success('Journal entry posted.');
      void queryClient.invalidateQueries({ queryKey: ['journals'] });
      setConfirmTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const voidMutation = useMutation({
    mutationFn: (id: string) => journalsApi.void(id),
    onSuccess: () => {
      toast.success('Journal entry voided.');
      void queryClient.invalidateQueries({ queryKey: ['journals'] });
      setConfirmTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const accountOptions = (accounts.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.code} · ${item.name}`,
  }));

  const watchedLines = form.watch('lines');
  const totals = (watchedLines ?? []).reduce(
    (acc, line) => ({
      debit: acc.debit + Number(line.debit || 0),
      credit: acc.credit + Number(line.credit || 0),
    }),
    { debit: 0, credit: 0 },
  );
  const balanced = totals.debit > 0 && Math.abs(totals.debit - totals.credit) < 0.005;

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: JournalInput = {
      entryDate: values.entryDate,
      memo: values.memo || undefined,
      reference: values.reference || undefined,
      lines: values.lines.map(
        (line): JournalLineInput => ({
          accountId: line.accountId,
          debit: Number(line.debit || 0),
          credit: Number(line.credit || 0),
          description: line.description || undefined,
        }),
      ),
    };
    createMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<JournalEntry>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'entryDate', header: 'Date', render: (row) => formatDate(row.entryDate) },
    { key: 'memo', header: 'Memo', render: (row) => row.memo ?? '—' },
    { key: 'lines', header: 'Lines', render: (row) => row._count?.lines ?? row.lines?.length ?? 0 },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-28 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.status === 'DRAFT' && (
            <Button variant="ghost" size="sm" onClick={() => setConfirmTarget({ action: 'post', entry: row })}>
              <CheckCircle2 className="h-4 w-4" /> Post
            </Button>
          )}
          {row.status === 'POSTED' && (
            <Button variant="ghost" size="sm" onClick={() => setConfirmTarget({ action: 'void', entry: row })}>
              <Ban className="h-4 w-4" /> Void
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
          <h2 className="text-2xl font-semibold tracking-tight">Journals</h2>
          <p className="mt-1 text-sm text-muted-foreground">Record and post double-entry journal entries.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New entry
        </Button>
      </div>

      <Panel
        title="Journal entries"
        description={meta ? `${meta.total} entr${meta.total === 1 ? 'y' : 'ies'}` : undefined}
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
              placeholder="Search entries…"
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
          emptyMessage="No journal entries yet. Create your first entry."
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>New journal entry</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="Entry date" htmlFor="entryDate" error={form.formState.errors.entryDate?.message}>
              <Input id="entryDate" type="date" {...form.register('entryDate')} />
            </FormField>
            <FormField label="Memo" htmlFor="memo">
              <Input id="memo" {...form.register('memo')} />
            </FormField>
            <FormField label="Reference" htmlFor="reference" className="sm:col-span-2">
              <Input id="reference" {...form.register('reference')} />
            </FormField>

            <div className="space-y-3 sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Lines</span>
                <Button type="button" variant="outline" size="sm" onClick={() => append({ ...emptyLine })}>
                  <Plus className="h-4 w-4" /> Add line
                </Button>
              </div>

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-2 sm:grid-cols-[1.4fr_0.7fr_0.7fr_1.4fr_auto] sm:items-end"
                >
                  <FormField
                    label="Account"
                    htmlFor={`line-account-${index}`}
                    error={form.formState.errors.lines?.[index]?.accountId?.message}
                  >
                    <SelectField
                      id={`line-account-${index}`}
                      value={form.watch(`lines.${index}.accountId`) ?? ''}
                      onChange={(value) => form.setValue(`lines.${index}.accountId`, value)}
                      options={accountOptions}
                      placeholder="Select account"
                    />
                  </FormField>
                  <FormField label="Debit" htmlFor={`line-debit-${index}`}>
                    <Input
                      id={`line-debit-${index}`}
                      type="number"
                      step="0.01"
                      min="0"
                      {...form.register(`lines.${index}.debit`)}
                    />
                  </FormField>
                  <FormField label="Credit" htmlFor={`line-credit-${index}`}>
                    <Input
                      id={`line-credit-${index}`}
                      type="number"
                      step="0.01"
                      min="0"
                      {...form.register(`lines.${index}.credit`)}
                    />
                  </FormField>
                  <FormField label="Description" htmlFor={`line-desc-${index}`}>
                    <Input id={`line-desc-${index}`} {...form.register(`lines.${index}.description`)} />
                  </FormField>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(index)}
                    aria-label="Remove line"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}

              <p className="text-xs text-muted-foreground">
                Debits {money(totals.debit)} · Credits {money(totals.credit)} ·{' '}
                <span className={balanced ? 'font-medium text-emerald-600' : 'font-medium text-destructive'}>
                  {balanced ? 'Balanced' : 'Out of balance'}
                </span>
              </p>
            </div>

            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Create entry
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
        title={confirmTarget?.action === 'void' ? 'Void journal entry' : 'Post journal entry'}
        description={
          confirmTarget?.action === 'void'
            ? `This will void “${confirmTarget?.entry.number ?? ''}”. This cannot be undone.`
            : `This will post “${confirmTarget?.entry.number ?? ''}” to the ledger.`
        }
        confirmLabel={confirmTarget?.action === 'void' ? 'Void' : 'Post'}
        busy={postMutation.isPending || voidMutation.isPending}
        onConfirm={() => {
          if (!confirmTarget) return;
          if (confirmTarget.action === 'post') postMutation.mutate(confirmTarget.entry.id);
          else voidMutation.mutate(confirmTarget.entry.id);
        }}
      />
    </div>
  );
}
