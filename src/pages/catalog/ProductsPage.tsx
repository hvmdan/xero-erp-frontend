import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createProduct,
  deleteProduct,
  listCategories,
  listProducts,
  listUnits,
  updateProduct,
  type Product,
  type ProductInput,
  type ProductStatus,
} from '@/lib/api/catalog';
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

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'DISCONTINUED', label: 'Discontinued' },
];

const TYPE_OPTIONS = [
  { value: 'GOODS', label: 'Goods' },
  { value: 'SERVICE', label: 'Service' },
];

const statusVariant: Record<ProductStatus, BadgeProps['variant']> = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  DISCONTINUED: 'destructive',
};

const formSchema = z.object({
  sku: z.string().min(1, 'SKU is required.'),
  name: z.string().min(1, 'Name is required.'),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  uomId: z.string().optional(),
  type: z.enum(['GOODS', 'SERVICE']),
  status: z.enum(['ACTIVE', 'INACTIVE', 'DISCONTINUED']),
  costPrice: z.string().optional(),
  salePrice: z.string().optional(),
  taxRate: z.string().optional(),
  reorderLevel: z.string().optional(),
  trackInventory: z.boolean(),
  barcode: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  sku: '',
  name: '',
  description: '',
  categoryId: '',
  uomId: '',
  type: 'GOODS',
  status: 'ACTIVE',
  costPrice: '0',
  salePrice: '0',
  taxRate: '0',
  reorderLevel: '0',
  trackInventory: true,
  barcode: '',
};

const money = (value: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));

export function ProductsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const initialSearch = useInitialSearch();
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues });

  const categories = useQuery({
    queryKey: ['categories', 'options'],
    queryFn: () => listCategories({ limit: 100 }),
  });
  const units = useQuery({
    queryKey: ['units', 'options'],
    queryFn: () => listUnits({ limit: 100 }),
  });

  const list = useQuery({
    queryKey: ['products', { page, limit, search, status, type }],
    queryFn: () =>
      listProducts({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
        type: type || undefined,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: ProductInput) =>
      editing ? updateProduct(editing.id, payload) : createProduct(payload),
    onSuccess: () => {
      toast.success(editing ? 'Product updated.' : 'Product created.');
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      setFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => {
      toast.success('Product deleted.');
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const categoryOptions = (categories.data?.data ?? []).map((item) => ({ value: item.id, label: item.name }));
  const unitOptions = (units.data?.data ?? []).map((item) => ({ value: item.id, label: `${item.name} (${item.code})` }));

  const openCreate = () => {
    setEditing(null);
    form.reset(defaultValues);
    setFormOpen(true);
  };

  const openEdit = (row: Product) => {
    setEditing(row);
    form.reset({
      sku: row.sku,
      name: row.name,
      description: row.description ?? '',
      categoryId: row.categoryId ?? '',
      uomId: row.uomId ?? '',
      type: row.type,
      status: row.status,
      costPrice: row.costPrice,
      salePrice: row.salePrice,
      taxRate: row.taxRate,
      reorderLevel: String(row.reorderLevel),
      trackInventory: row.trackInventory,
      barcode: row.barcode ?? '',
    });
    setFormOpen(true);
  };

  const submit = form.handleSubmit((values) => {
    const payload: ProductInput = {
      sku: values.sku,
      name: values.name,
      description: values.description || undefined,
      categoryId: values.categoryId || undefined,
      uomId: values.uomId || undefined,
      type: values.type,
      status: values.status,
      costPrice: values.costPrice ? Number(values.costPrice) : 0,
      salePrice: values.salePrice ? Number(values.salePrice) : 0,
      taxRate: values.taxRate ? Number(values.taxRate) : 0,
      reorderLevel: values.reorderLevel ? Number(values.reorderLevel) : 0,
      trackInventory: values.trackInventory,
      barcode: values.barcode || undefined,
    };
    saveMutation.mutate(payload);
  });

  const rows = list.data?.data ?? [];
  const meta = list.data?.meta;

  const columns: Column<Product>[] = [
    { key: 'sku', header: 'SKU', render: (row) => <span className="font-mono text-xs">{row.sku}</span> },
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.name}</p>
          {row.category && <p className="truncate text-xs text-muted-foreground">{row.category.name}</p>}
        </div>
      ),
    },
    { key: 'uom', header: 'Unit', render: (row) => (row.uom ? row.uom.code : '—') },
    { key: 'salePrice', header: 'Sale price', render: (row) => money(row.salePrice) },
    { key: 'type', header: 'Type', render: (row) => <Badge variant="outline">{row.type.toLowerCase()}</Badge> },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={statusVariant[row.status]}>{row.status.toLowerCase()}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label="Edit product">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(row)} aria-label="Delete product">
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
          <h2 className="text-2xl font-semibold tracking-tight">Products</h2>
          <p className="mt-1 text-sm text-muted-foreground">Your catalogue of goods and services.</p>
        </div>
        <Button variant="aurora" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New product
        </Button>
      </div>

      <Panel
        title="Product catalogue"
        description={meta ? `${meta.total} product${meta.total === 1 ? '' : 's'}` : undefined}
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
              placeholder="Search products…"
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
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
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
        </div>

        {list.isError && <p className="mb-3 text-sm text-destructive">{toMessage(list.error)}</p>}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={list.isPending}
          emptyMessage="No products yet. Add your first product to the catalogue."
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
            <DialogTitle>{editing ? 'Edit product' : 'New product'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2">
            <FormField label="SKU" htmlFor="sku" error={form.formState.errors.sku?.message}>
              <Input id="sku" {...form.register('sku')} />
            </FormField>
            <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message}>
              <Input id="name" {...form.register('name')} />
            </FormField>
            <FormField label="Category" htmlFor="categoryId">
              <SelectField
                id="categoryId"
                value={form.watch('categoryId') ?? ''}
                onChange={(value) => form.setValue('categoryId', value)}
                options={categoryOptions}
                placeholder="No category"
              />
            </FormField>
            <FormField label="Unit of measure" htmlFor="uomId">
              <SelectField
                id="uomId"
                value={form.watch('uomId') ?? ''}
                onChange={(value) => form.setValue('uomId', value)}
                options={unitOptions}
                placeholder="No unit"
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
            <FormField label="Status" htmlFor="status">
              <SelectField
                id="status"
                value={form.watch('status')}
                onChange={(value) => form.setValue('status', value as FormValues['status'])}
                options={STATUS_OPTIONS}
              />
            </FormField>
            <FormField label="Cost price" htmlFor="costPrice">
              <Input id="costPrice" type="number" step="0.01" min="0" {...form.register('costPrice')} />
            </FormField>
            <FormField label="Sale price" htmlFor="salePrice">
              <Input id="salePrice" type="number" step="0.01" min="0" {...form.register('salePrice')} />
            </FormField>
            <FormField label="Tax rate (%)" htmlFor="taxRate">
              <Input id="taxRate" type="number" step="0.01" min="0" {...form.register('taxRate')} />
            </FormField>
            <FormField label="Reorder level" htmlFor="reorderLevel">
              <Input id="reorderLevel" type="number" min="0" {...form.register('reorderLevel')} />
            </FormField>
            <FormField label="Barcode" htmlFor="barcode">
              <Input id="barcode" {...form.register('barcode')} />
            </FormField>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input type="checkbox" className="h-4 w-4 rounded border-input" {...form.register('trackInventory')} />
              Track inventory
            </label>
            <FormField label="Description" htmlFor="description" className="sm:col-span-2">
              <Textarea id="description" {...form.register('description')} />
            </FormField>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {editing ? 'Save changes' : 'Create product'}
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
        title="Delete product"
        description={`This will permanently delete “${deleteTarget?.name ?? ''}”.`}
        busy={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  );
}
