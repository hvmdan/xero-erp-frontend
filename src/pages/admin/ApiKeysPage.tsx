import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Copy, KeyRound, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiKeysApi, type ApiKey, type ApiKeyWithSecret } from '@/lib/api/apiKeys';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const formSchema = z.object({
  name: z.string().min(1, 'Name is required.').max(80),
  scopes: z.string().optional(),
  expiresAt: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;
const defaultValues: FormValues = { name: '', scopes: '', expiresAt: '' };

export function ApiKeysPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiKey | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const list = useQuery({ queryKey: ['api-keys'], queryFn: () => apiKeysApi.list() });

  const createMutation = useMutation({
    mutationFn: (payload: { name: string; scopes?: string[]; expiresAt?: string }) =>
      apiKeysApi.create(payload),
    onSuccess: (result) => {
      toast.success('API key created. Copy it now — it will not be shown again.');
      setSecret((result.data as ApiKeyWithSecret).key);
      setFormOpen(false);
      form.reset(defaultValues);
      void queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => apiKeysApi.revoke(id),
    onSuccess: () => {
      toast.success('API key revoked.');
      setRevokeTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiKeysApi.remove(id),
    onSuccess: () => {
      toast.success('API key deleted.');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const submit = form.handleSubmit((values) => {
    const scopes = (values.scopes ?? '')
      .split(',')
      .map((scope) => scope.trim())
      .filter(Boolean);
    createMutation.mutate({
      name: values.name,
      scopes: scopes.length ? scopes : undefined,
      expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : undefined,
    });
  });

  const copySecret = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Copied to clipboard.');
    } catch {
      toast.error('Copy failed — select the key manually.');
    }
  };

  const rows = list.data?.data ?? [];

  const columns: Column<ApiKey>[] = [
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
    {
      key: 'prefix',
      header: 'Key',
      render: (row) => <span className="font-mono text-xs">{row.prefix}••••••••</span>,
    },
    {
      key: 'scopes',
      header: 'Scopes',
      render: (row) =>
        row.scopes.length ? (
          <div className="flex flex-wrap gap-1">
            {row.scopes.map((scope) => (
              <Badge key={scope} variant="outline">
                {scope}
              </Badge>
            ))}
          </div>
        ) : (
          <Badge variant="secondary">Full access</Badge>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) =>
        row.revokedAt ? (
          <Badge variant="destructive">Revoked</Badge>
        ) : row.expiresAt && new Date(row.expiresAt) < new Date() ? (
          <Badge variant="warning">Expired</Badge>
        ) : (
          <Badge variant="success">Active</Badge>
        ),
    },
    {
      key: 'lastUsedAt',
      header: 'Last used',
      render: (row) => (row.lastUsedAt ? new Date(row.lastUsedAt).toLocaleString() : 'Never'),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-28 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {!row.revokedAt && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setRevokeTarget(row)}
              aria-label="Revoke key"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete key">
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
          <h2 className="text-2xl font-semibold tracking-tight">API Keys</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Issue machine-to-machine credentials for the REST API. Send them as an{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">x-api-key</code> header.
          </p>
        </div>
        <Button variant="aurora" onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" /> New API key
        </Button>
      </div>

      <Panel title="Keys" description={rows.length ? `${rows.length} key${rows.length === 1 ? '' : 's'}` : undefined}>
        {list.isError && <p className="mb-3 text-sm text-destructive">{toMessage(list.error)}</p>}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={list.isPending}
          emptyMessage="No API keys yet. Create one to access the API programmatically."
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
          if (!open) form.reset(defaultValues);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New API key</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4">
            <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message}>
              <Input id="name" {...form.register('name')} placeholder="e.g. Warehouse integration" />
            </FormField>
            <FormField
              label="Scopes"
              htmlFor="scopes"
              hint="Comma-separated permissions (e.g. invoices:read, customers:write). Leave blank for full access."
            >
              <Input id="scopes" {...form.register('scopes')} placeholder="invoices:read, products:read" />
            </FormField>
            <FormField label="Expires at" htmlFor="expiresAt" hint="Optional. The key stops working after this date.">
              <Input id="expiresAt" type="date" {...form.register('expiresAt')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Create key
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(secret)} onOpenChange={(open) => !open && setSecret(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5" /> Your new API key
            </DialogTitle>
            <DialogDescription>
              Copy this key now. For security it is stored hashed and cannot be shown again.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex items-center gap-2">
            <Input readOnly value={secret ?? ''} className="font-mono text-xs" />
            <Button variant="outline" size="icon" onClick={() => secret && copySecret(secret)} aria-label="Copy key">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setSecret(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke API key"
        description={`“${revokeTarget?.name ?? ''}” will stop working immediately.`}
        confirmLabel="Revoke"
        busy={revokeMutation.isPending}
        onConfirm={() => revokeTarget && revokeMutation.mutate(revokeTarget.id)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete API key"
        description={`This permanently deletes “${deleteTarget?.name ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
