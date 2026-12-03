import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Copy, Pencil, Plus, RefreshCw, Send, Trash2, Webhook } from 'lucide-react';
import { toast } from 'sonner';
import {
  webhooksApi,
  type WebhookDelivery,
  type WebhookDeliveryStatus,
  type WebhookEndpoint,
} from '@/lib/api/webhooks';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const formSchema = z.object({
  url: z.string().url('Enter a valid URL.'),
  description: z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;
const defaultValues: FormValues = { url: '', description: '' };

const STATUS_VARIANT: Record<WebhookDeliveryStatus, BadgeProps['variant']> = {
  SUCCESS: 'success',
  FAILED: 'destructive',
  PENDING: 'warning',
};

export function WebhooksPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WebhookEndpoint | null>(null);
  const [events, setEvents] = useState<string[]>(['*']);
  const [secret, setSecret] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WebhookEndpoint | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const catalogue = useQuery({ queryKey: ['webhook-events'], queryFn: () => webhooksApi.events() });
  const list = useQuery({ queryKey: ['webhooks'], queryFn: () => webhooksApi.list({ limit: 100 }) });
  const deliveries = useQuery({
    queryKey: ['webhook-deliveries'],
    queryFn: () => webhooksApi.deliveries({ limit: 20 }),
    refetchInterval: 15000,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: { url: string; description?: string; events: string[] }) =>
      editing ? webhooksApi.update(editing.id, payload) : webhooksApi.create(payload),
    onSuccess: (result) => {
      toast.success(editing ? 'Endpoint updated.' : 'Endpoint created.');
      const created = result.data as WebhookEndpoint & { secret?: string };
      if (!editing && created.secret) setSecret(created.secret);
      setFormOpen(false);
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ['webhooks'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => webhooksApi.remove(id),
    onSuccess: () => {
      toast.success('Endpoint deleted.');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['webhooks'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const rotateMutation = useMutation({
    mutationFn: (id: string) => webhooksApi.rotate(id),
    onSuccess: (result) => {
      toast.success('Signing secret rotated.');
      setSecret(result.data.secret);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const testMutation = useMutation({
    mutationFn: (id: string) => webhooksApi.test(id),
    onSuccess: () => {
      toast.success('Test delivery queued.');
      setTimeout(() => void queryClient.invalidateQueries({ queryKey: ['webhook-deliveries'] }), 1500);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setEvents(['*']);
    setFormOpen(true);
  };

  const openEdit = (row: WebhookEndpoint) => {
    setEditing(row);
    form.reset({ url: row.url, description: row.description ?? '' });
    setEvents(row.events);
    setFormOpen(true);
  };

  const toggleEvent = (name: string) => {
    setEvents((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    );
  };

  const submit = form.handleSubmit((values) => {
    if (!events.length) {
      toast.error('Select at least one event.');
      return;
    }
    saveMutation.mutate({
      url: values.url,
      description: values.description || undefined,
      events,
    });
  });

  const copySecret = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Copied to clipboard.');
    } catch {
      toast.error('Copy failed — select the secret manually.');
    }
  };

  const rows = list.data?.data ?? [];
  const deliveryRows = deliveries.data?.data ?? [];

  const columns: Column<WebhookEndpoint>[] = [
    {
      key: 'url',
      header: 'Endpoint',
      render: (row) => (
        <div>
          <p className="font-mono text-xs">{row.url}</p>
          {row.description && <p className="text-xs text-muted-foreground">{row.description}</p>}
        </div>
      ),
    },
    {
      key: 'events',
      header: 'Events',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.events.slice(0, 3).map((event) => (
            <Badge key={event} variant="outline">
              {event}
            </Badge>
          ))}
          {row.events.length > 3 && <Badge variant="secondary">+{row.events.length - 3}</Badge>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) =>
        row.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="secondary">Paused</Badge>,
    },
    { key: 'deliveries', header: 'Deliveries', render: (row) => row.deliveryCount ?? 0 },
    {
      key: 'actions',
      header: '',
      className: 'w-40 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => testMutation.mutate(row.id)} aria-label="Send test">
            <Send className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => rotateMutation.mutate(row.id)} aria-label="Rotate secret">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit endpoint">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete endpoint">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  const deliveryColumns: Column<WebhookDelivery>[] = [
    {
      key: 'createdAt',
      header: 'Time',
      render: (row) => <span className="whitespace-nowrap text-xs">{new Date(row.createdAt).toLocaleString()}</span>,
    },
    { key: 'event', header: 'Event', render: (row) => <Badge variant="outline">{row.event}</Badge> },
    {
      key: 'endpoint',
      header: 'Endpoint',
      render: (row) => <span className="font-mono text-xs">{row.endpoint?.url ?? '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={STATUS_VARIANT[row.status]}>{row.status}</Badge>,
    },
    {
      key: 'response',
      header: 'Response',
      render: (row) => (
        <span className="text-xs">
          {row.responseCode ?? '—'}
          {row.durationMs != null ? ` · ${row.durationMs}ms` : ''}
          {row.error ? ` · ${row.error}` : ''}
        </span>
      ),
    },
    { key: 'attempts', header: 'Attempts', render: (row) => row.attempts },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Webhooks</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Push real-time events to external systems. Payloads are signed with an HMAC-SHA256 signature.
          </p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New endpoint
        </Button>
      </div>

      <Panel title="Endpoints" description={rows.length ? `${rows.length} endpoint${rows.length === 1 ? '' : 's'}` : undefined}>
        {list.isError && <p className="mb-3 text-sm text-destructive">{toMessage(list.error)}</p>}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={list.isPending}
          emptyMessage="No webhook endpoints yet. Add one to receive event callbacks."
          page={1}
          limit={rows.length || 1}
          total={rows.length}
          onPageChange={() => undefined}
        />
      </Panel>

      <Panel
        title="Recent deliveries"
        description="The last 20 delivery attempts, refreshed automatically."
      >
        {deliveries.isError && <p className="mb-3 text-sm text-destructive">{toMessage(deliveries.error)}</p>}
        <DataTable
          columns={deliveryColumns}
          rows={deliveryRows}
          rowKey={(row) => row.id}
          loading={deliveries.isPending}
          emptyMessage="No deliveries recorded yet."
          page={1}
          limit={deliveryRows.length || 1}
          total={deliveryRows.length}
          onPageChange={() => undefined}
        />
      </Panel>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setEditing(null);
            form.reset(defaultValues);
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit endpoint' : 'New webhook endpoint'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4">
            <FormField label="URL" htmlFor="url" error={form.formState.errors.url?.message}>
              <Input id="url" {...form.register('url')} placeholder="https://example.com/hooks/xero" />
            </FormField>
            <FormField label="Description" htmlFor="description">
              <Input id="description" {...form.register('description')} placeholder="Optional label" />
            </FormField>
            <div>
              <p className="text-sm font-medium">Events</p>
              <p className="mb-2 text-xs text-muted-foreground">
                Choose which events to subscribe to.
              </p>
              <div className="flex flex-wrap gap-2">
                {(catalogue.data?.data ?? []).map((event) => {
                  const active = events.includes(event.name);
                  return (
                    <button
                      key={event.name}
                      type="button"
                      title={event.description}
                      onClick={() => toggleEvent(event.name)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                        active
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
                      )}
                    >
                      {event.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create endpoint'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(secret)} onOpenChange={(open) => !open && setSecret(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Webhook className="h-5 w-5" /> Signing secret
            </DialogTitle>
            <DialogDescription>
              Use this secret to verify the <code>x-xero-signature</code> header. It is shown only once.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex items-center gap-2">
            <Input readOnly value={secret ?? ''} className="font-mono text-xs" />
            <Button variant="outline" size="icon" onClick={() => secret && copySecret(secret)} aria-label="Copy secret">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setSecret(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete endpoint"
        description={`This permanently deletes “${deleteTarget?.url ?? ''}” and its delivery history.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
