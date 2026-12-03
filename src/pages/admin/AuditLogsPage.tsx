import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import {
  auditLogsApi,
  type AuditAction,
  type AuditLog,
  type AuditLogQuery,
} from '@/lib/api/admin';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const ACTIONS: AuditAction[] = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'LOGOUT',
  'LOGIN_FAILED',
  'PASSWORD_CHANGE',
  'PASSWORD_RESET',
  'TOKEN_REFRESH',
  'TWO_FACTOR_ENABLE',
  'TWO_FACTOR_DISABLE',
  'ROLE_ASSIGN',
];

export function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [selected, setSelected] = useState<AuditLog | null>(null);

  const list = useQuery({
    queryKey: ['audit-logs', { page, limit, search, action, entityType }],
    queryFn: () => {
      const query: AuditLogQuery = { page, limit };
      if (search) query.search = search;
      if (action) query.action = action as AuditAction;
      if (entityType) query.entityType = entityType;
      return auditLogsApi.list(query);
    },
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<AuditLog>[] = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (row) => <span className="whitespace-nowrap">{new Date(row.createdAt).toLocaleString()}</span>,
    },
    { key: 'action', header: 'Action', render: (row) => <Badge variant="outline">{row.action}</Badge> },
    { key: 'entityType', header: 'Entity', render: (row) => row.entityType },
    {
      key: 'entityId',
      header: 'Entity ID',
      render: (row) => (row.entityId ? <span className="font-mono text-xs">{row.entityId}</span> : '—'),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (row) => (row.actor ? `${row.actor.firstName} ${row.actor.lastName}` : row.actorType),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Audit Logs</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A read-only trail of activity across your workspace.
          </p>
        </div>
      </div>

      <Panel
        title="Activity"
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
              placeholder="Search audit logs…"
              className="pl-9"
            />
          </div>
          <select
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-card/60 px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All actions</option>
            {ACTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <Input
            value={entityType}
            onChange={(event) => {
              setEntityType(event.target.value);
              setPage(1);
            }}
            placeholder="Entity type"
            className="max-w-[180px]"
          />
        </div>

        {list.isError && <p className="mb-3 text-sm text-destructive">{toMessage(list.error)}</p>}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={list.isPending}
          emptyMessage="No audit log entries found."
          page={page}
          limit={limit}
          total={meta?.total ?? 0}
          onPageChange={setPage}
          onRowClick={setSelected}
        />
      </Panel>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Audit log detail</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="mt-2 space-y-3 text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <p>
                  <span className="text-muted-foreground">Action: </span>
                  <Badge variant="outline">{selected.action}</Badge>
                </p>
                <p>
                  <span className="text-muted-foreground">Entity: </span>
                  {selected.entityType}
                  {selected.entityId ? ` · ${selected.entityId}` : ''}
                </p>
                <p>
                  <span className="text-muted-foreground">Actor: </span>
                  {selected.actor
                    ? `${selected.actor.firstName} ${selected.actor.lastName}`
                    : selected.actorType}
                </p>
                <p>
                  <span className="text-muted-foreground">Timestamp: </span>
                  {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">Changes</p>
                {selected.changes == null ? (
                  <p className="text-sm text-muted-foreground">No changes</p>
                ) : (
                  <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-xs">
                    {JSON.stringify(selected.changes, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
