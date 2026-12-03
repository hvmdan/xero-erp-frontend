import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  bomsApi,
  type Bom,
  type BomComponentInput,
  type BomInput,
} from '@/lib/api/manufacturing';
import { listProducts } from '@/lib/api/catalog';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Panel } from '@/components/dashboard/Panel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField, SelectField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const componentSchema = z.object({
  componentProductId: z.string().min(1, 'Component is required.'),
  quantity: z.string().min(1, 'Quantity is required.'),
  scrapPercent: z.string().optional(),
});

const formSchema = z.object({
  productId: z.string().min(1, 'Product is required.'),
  name: z.string().min(1, 'Name is required.'),
  version: z.string().optional(),
  quantity: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean(),
  components: z.array(componentSchema),
});

type FormValues = z.infer<typeof formSchema>;

const emptyComponent = { componentProductId: '', quantity: '1', scrapPercent: '0' };

const defaultValues: FormValues = {
  productId: '',
  name: '',
  version: '1',
  quantity: '1',
  notes: '',
  isActive: true,
  components: [{ ...emptyComponent }],
};

export function BomsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Bom | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Bom | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'components' });

  const products = useQuery({
    queryKey: ['products', 'options'],
    queryFn: () => listProducts({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['boms', { page, limit, search, active }],
    queryFn: () =>
      bomsApi.list({
        page,
        limit,
        search: search || undefined,
        isActive: active === '' ? undefined : active === 'true',
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: BomInput) => (editing ? bomsApi.update(editing.id, payload) : bomsApi.create(payload)),
    onSuccess: () => {
      toast.success(editing ? 'Bill of materials updated.' : 'Bill of materials created.');
      void queryClient.invalidateQueries({ queryKey: ['boms'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => bomsApi.remove(id),
    onSuccess: () => {
      toast.success('Bill of materials deleted.');
      void queryClient.invalidateQueries({ queryKey: ['boms'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const productOptions = (products.data?.data ?? []).map((item) => ({
    value: item.id,
    label: `${item.name} (${item.sku})`,
  }));

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: Bom) => {
    setEditing(row);
    form.reset({
      productId: row.productId,
      name: row.name,
      version: row.version,
      quantity: String(row.quantity),
      notes: row.notes ?? '',
      isActive: row.isActive,
      components: row.components.map((component) => ({
        componentProductId: component.componentProductId,
        quantity: String(component.quantity),
        scrapPercent: String(component.scrapPercent),
      })),
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: BomInput = {
      productId: values.productId,
      name: values.name,
      version: values.version || undefined,
      quantity: values.quantity ? Number(values.quantity) : undefined,
      notes: values.notes || undefined,
      isActive: values.isActive,
      components: values.components.map(
        (component): BomComponentInput => ({
          componentProductId: component.componentProductId,
          quantity: Number(component.quantity),
          scrapPercent: component.scrapPercent ? Number(component.scrapPercent) : undefined,
        }),
      ),
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Bom>[] = [
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium">{row.name}</span> },
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate">{row.product.name}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{row.product.sku}</p>
        </div>
      ),
    },
    { key: 'version', header: 'Version', render: (row) => row.version },
    { key: 'quantity', header: 'Quantity', render: (row) => String(row.quantity) },
    {
      key: 'isActive',
      header: 'State',
      render: (row) => (
        <Badge variant={row.isActive ? 'success' : 'secondary'}>{row.isActive ? 'Active' : 'Inactive'}</Badge>
      ),
    },
    { key: 'components', header: 'Components', render: (row) => row.components?.length ?? 0 },
    {
      key: 'actions',
      header: '',
      className: 'w-24 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit bill of materials">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete bill of materials">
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
          <h2 className="text-2xl font-semibold tracking-tight">Bills of Materials</h2>
          <p className="mt-1 text-sm text-muted-foreground">Define the components that make up each product.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New BOM
        </Button>
      </div>

      <Panel
        title="Bills of materials"
        description={meta ? `${meta.total} BOM${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search bills of materials…"
              className="pl-9"
            />
          </div>
          <select
            value={active}
            onChange={(event) => {
              setActive(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-card/60 px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All states</option>
            {ACTIVE_OPTIONS.map((option) => (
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
          emptyMessage="No bills of materials yet. Create your first BOM."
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit bill of materials' : 'New bill of materials'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="Product" htmlFor="productId" error={form.formState.errors.productId?.message}>
              <SelectField
                id="productId"
                value={form.watch('productId') ?? ''}
                onChange={(value) => form.setValue('productId', value)}
                options={productOptions}
                placeholder="Select product"
              />
            </FormField>
            <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message}>
              <Input id="name" {...form.register('name')} />
            </FormField>
            <FormField label="Version" htmlFor="version">
              <Input id="version" {...form.register('version')} />
            </FormField>
            <FormField label="Quantity" htmlFor="quantity">
              <Input id="quantity" type="number" step="0.01" min="0" {...form.register('quantity')} />
            </FormField>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input type="checkbox" className="h-4 w-4 rounded border-input" {...form.register('isActive')} />
              Active
            </label>

            <div className="space-y-3 sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Components</span>
                <Button type="button" variant="outline" size="sm" onClick={() => append({ ...emptyComponent })}>
                  <Plus className="h-4 w-4" /> Add component
                </Button>
              </div>

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-2 sm:grid-cols-[1.6fr_0.8fr_0.8fr_auto] sm:items-end"
                >
                  <FormField
                    label="Component"
                    htmlFor={`component-product-${index}`}
                    error={form.formState.errors.components?.[index]?.componentProductId?.message}
                  >
                    <SelectField
                      id={`component-product-${index}`}
                      value={form.watch(`components.${index}.componentProductId`) ?? ''}
                      onChange={(value) => form.setValue(`components.${index}.componentProductId`, value)}
                      options={productOptions}
                      placeholder="Select component"
                    />
                  </FormField>
                  <FormField
                    label="Quantity"
                    htmlFor={`component-qty-${index}`}
                    error={form.formState.errors.components?.[index]?.quantity?.message}
                  >
                    <Input
                      id={`component-qty-${index}`}
                      type="number"
                      step="0.01"
                      min="0"
                      {...form.register(`components.${index}.quantity`)}
                    />
                  </FormField>
                  <FormField label="Scrap %" htmlFor={`component-scrap-${index}`}>
                    <Input
                      id={`component-scrap-${index}`}
                      type="number"
                      step="0.01"
                      min="0"
                      {...form.register(`components.${index}.scrapPercent`)}
                    />
                  </FormField>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(index)}
                    aria-label="Remove component"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>

            <FormField label="Notes" htmlFor="notes" className="sm:col-span-2">
              <Textarea id="notes" {...form.register('notes')} />
            </FormField>

            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create BOM'}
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
        title="Delete bill of materials"
        description={`This will permanently delete “${deleteTarget?.name ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
