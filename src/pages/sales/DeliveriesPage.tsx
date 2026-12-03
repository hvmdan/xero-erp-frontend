import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PackageCheck, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createDelivery,
  listDeliveries,
  postDelivery,
  type CreateDeliveryInput,
  type Delivery,
  type DocumentStatus,
} from '@/lib/api/sales';
import { listCustomers } from '@/lib/api/partners';
import { listProducts } from '@/lib/api/catalog';
import { listWarehouses } from '@/lib/api/inventory';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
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
  { value: 'DRAFT', label: 'Draft' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const statusVariant: Record<DocumentStatus, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  POSTED: 'success',
  CANCELLED: 'destructive',
};

const lineSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  quantity: z.string().min(1, 'Quantity is required.'),
});

const formSchema = z.object({
  customerId: z.string().min(1, 'Customer is required.'),
  deliveryDate: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(lineSchema).min(1, 'Add at least one line.'),
});

type FormValues = z.infer<typeof formSchema>;

const emptyLine: FormValues['lines'][number] = {
  productId: '',
  quantity: '1',
};

const defaultValues: FormValues = {
  customerId: '',
  deliveryDate: '',
  notes: '',
  lines: [{ ...emptyLine }],
};

const dateOnly = (value: string | null) => (value ? value.slice(0, 10) : '');

export function DeliveriesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [postTarget, setPostTarget] = useState<Delivery | null>(null);
  const [postWarehouseId, setPostWarehouseId] = useState('');

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'lines' });

  const customers = useQuery({
    queryKey: ['customers', 'options'],
    queryFn: () => listCustomers({ limit: 100 }),
  });
  const products = useQuery({
    queryKey: ['products', 'options'],
    queryFn: () => listProducts({ limit: 100 }),
  });
  const warehouses = useQuery({
    queryKey: ['warehouses', 'options'],
    queryFn: () => listWarehouses({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['deliveries', { page, limit, search, status }],
    queryFn: () =>
      listDeliveries({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: CreateDeliveryInput) => createDelivery(payload),
    onSuccess: () => {
      toast.success('Delivery created.');
      void queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      setFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const postMutation = useMutation({
    mutationFn: ({ id, warehouseId }: { id: string; warehouseId: string }) => postDelivery(id, warehouseId),
    onSuccess: () => {
      toast.success('Delivery posted.');
      void queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      setPostTarget(null);
      setPostWarehouseId('');
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const customerOptions = (customers.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.sku} — ${item.name}`,
  }));
  const warehouseOptions = (warehouses.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.code} — ${item.name}`,
  }));

  const openCreate = () => {
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: CreateDeliveryInput = {
      customerId: values.customerId,
      deliveryDate: values.deliveryDate || undefined,
      notes: values.notes || undefined,
      lines: values.lines.map((line) => ({
        productId: line.productId,
        quantity: Number(line.quantity),
      })),
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Delivery>[] = [
    { key: 'number', header: 'Number', render: (row) => <span className="font-mono text-xs">{row.number}</span> },
    { key: 'customer', header: 'Customer', render: (row) => row.customer?.name ?? '—' },
    { key: 'deliveryDate', header: 'Delivery date', render: (row) => dateOnly(row.deliveryDate) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    { key: 'lines', header: 'Lines', render: (row) => row._count?.lines ?? 0 },
    {
      key: 'actions',
      header: '',
      className: 'w-16 text-right',
      render: (row) =>
        row.status === 'DRAFT' ? (
          <div className="flex items-center justify-end">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setPostTarget(row);
                setPostWarehouseId('');
              }}
              aria-label="Post delivery"
            >
              <PackageCheck className="h-4 w-4" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Deliveries</h2>
          <p className="mt-1 text-sm text-muted-foreground">Create and post customer deliveries.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New delivery
        </Button>
      </div>

      <Panel
        title="Deliveries"
        description={meta ? `${meta.total} deliver${meta.total === 1 ? 'y' : 'ies'}` : undefined}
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
              placeholder="Search deliveries…"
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
          emptyMessage="No deliveries yet. Create your first delivery."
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
            <DialogTitle>New delivery</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="Customer" htmlFor="customerId" error={form.formState.errors.customerId?.message}>
              <SelectField
                id="customerId"
                value={form.watch('customerId')}
                onChange={(value) => form.setValue('customerId', value, { shouldValidate: true })}
                options={customerOptions}
                placeholder="Select customer"
              />
            </FormField>
            <FormField label="Delivery date" htmlFor="deliveryDate">
              <Input id="deliveryDate" type="date" {...form.register('deliveryDate')} />
            </FormField>
            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>

            <div className="sm:col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium">Lines</span>
                <Button type="button" variant="outline" size="sm" onClick={() => append({ ...emptyLine })}>
                  <Plus className="h-4 w-4" /> Add line
                </Button>
              </div>
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="rounded-lg border border-border/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Line {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => remove(index)}
                        aria-label="Remove line"
                        disabled={fields.length === 1}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        label="Product"
                        htmlFor={`lines.${index}.productId`}
                        error={form.formState.errors.lines?.[index]?.productId?.message}
                      >
                        <SelectField
                          id={`lines.${index}.productId`}
                          value={form.watch(`lines.${index}.productId`)}
                          onChange={(value) =>
                            form.setValue(`lines.${index}.productId`, value, { shouldValidate: true })
                          }
                          options={productOptions}
                          placeholder="Select product"
                        />
                      </FormField>
                      <FormField label="Quantity" error={form.formState.errors.lines?.[index]?.quantity?.message}>
                        <Input type="number" step="1" min="0" {...form.register(`lines.${index}.quantity`)} />
                      </FormField>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                Create delivery
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(postTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setPostTarget(null);
            setPostWarehouseId('');
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Post delivery</DialogTitle>
          </DialogHeader>
          <div className="mt-2">
            <FormField label="Warehouse" htmlFor="postWarehouseId">
              <SelectField
                id="postWarehouseId"
                value={postWarehouseId}
                onChange={(value) => setPostWarehouseId(value)}
                options={warehouseOptions}
                placeholder="Select warehouse"
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPostTarget(null);
                setPostWarehouseId('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!postWarehouseId || postMutation.isPending}
              onClick={() => postTarget && postMutation.mutate({ id: postTarget.id, warehouseId: postWarehouseId })}
            >
              Post delivery
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
