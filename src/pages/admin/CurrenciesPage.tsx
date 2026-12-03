import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Banknote, Plus, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  currenciesApi,
  exchangeRatesApi,
  type Currency,
  type CurrencyInput,
  type ExchangeRate,
  type ExchangeRateInput,
} from '@/lib/api/admin';
import { toMessage } from '@/lib/api/client';
import { DataTable, type Column } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField, SelectField } from '@/components/common/FormField';
import { Panel } from '@/components/dashboard/Panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const currencySchema = z.object({
  code: z.string().length(3, 'Use a 3-letter ISO code.'),
  name: z.string().min(1, 'Name is required.'),
  symbol: z.string().optional(),
  isBase: z.boolean(),
  isActive: z.boolean(),
});

const rateSchema = z.object({
  fromCurrency: z.string().min(3, 'Required.'),
  toCurrency: z.string().min(3, 'Required.'),
  rate: z.string().refine((value) => Number(value) > 0, 'Rate must be greater than zero.'),
  effectiveAt: z.string().optional(),
});

type CurrencyValues = z.infer<typeof currencySchema>;
type RateValues = z.infer<typeof rateSchema>;

const currencyDefaults: CurrencyValues = { code: '', name: '', symbol: '', isBase: false, isActive: true };
const rateDefaults: RateValues = { fromCurrency: '', toCurrency: '', rate: '1', effectiveAt: '' };

export function CurrenciesPage() {
  const queryClient = useQueryClient();
  const [currencyFormOpen, setCurrencyFormOpen] = useState(false);
  const [editing, setEditing] = useState<Currency | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Currency | null>(null);
  const [rateFormOpen, setRateFormOpen] = useState(false);
  const [rateTarget, setRateTarget] = useState<ExchangeRate | null>(null);
  const [convertFrom, setConvertFrom] = useState('');
  const [convertTo, setConvertTo] = useState('');
  const [convertAmount, setConvertAmount] = useState('1');

  const currencyForm = useForm<CurrencyValues>({ resolver: zodResolver(currencySchema), defaultValues: currencyDefaults });
  const rateForm = useForm<RateValues>({ resolver: zodResolver(rateSchema), defaultValues: rateDefaults });

  const currenciesQuery = useQuery({ queryKey: ['currencies'], queryFn: () => currenciesApi.list({ limit: 100 }) });
  const ratesQuery = useQuery({ queryKey: ['exchange-rates'], queryFn: () => exchangeRatesApi.list({ limit: 100 }) });

  const currencies = currenciesQuery.data?.data ?? [];
  const rates = ratesQuery.data?.data ?? [];

  const currencyOptions = useMemo(
    () => currencies.map((currency) => ({ value: currency.code, label: `${currency.code} — ${currency.name}` })),
    [currencies],
  );

  const saveCurrency = useMutation({
    mutationFn: (payload: CurrencyInput) =>
      editing ? currenciesApi.update(editing.id, payload) : currenciesApi.create(payload),
    onSuccess: () => {
      toast.success(editing ? 'Currency updated.' : 'Currency created.');
      void queryClient.invalidateQueries({ queryKey: ['currencies'] });
      setCurrencyFormOpen(false);
      setEditing(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteCurrency = useMutation({
    mutationFn: (id: string) => currenciesApi.remove(id),
    onSuccess: () => {
      toast.success('Currency deleted.');
      void queryClient.invalidateQueries({ queryKey: ['currencies'] });
      setDeleteTarget(null);
    },
    onError: (error) => {
      toast.error(toMessage(error));
      setDeleteTarget(null);
    },
  });

  const saveRate = useMutation({
    mutationFn: (payload: ExchangeRateInput) => exchangeRatesApi.create(payload),
    onSuccess: () => {
      toast.success('Exchange rate saved.');
      void queryClient.invalidateQueries({ queryKey: ['exchange-rates'] });
      setRateFormOpen(false);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const deleteRate = useMutation({
    mutationFn: (id: string) => exchangeRatesApi.remove(id),
    onSuccess: () => {
      toast.success('Exchange rate deleted.');
      void queryClient.invalidateQueries({ queryKey: ['exchange-rates'] });
      setRateTarget(null);
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const submitCurrency = currencyForm.handleSubmit((values) => {
    saveCurrency.mutate({
      code: values.code.toUpperCase(),
      name: values.name,
      symbol: values.symbol || undefined,
      isBase: values.isBase,
      isActive: values.isActive,
    });
  });

  const submitRate = rateForm.handleSubmit((values) => {
    saveRate.mutate({
      fromCurrency: values.fromCurrency.toUpperCase(),
      toCurrency: values.toCurrency.toUpperCase(),
      rate: Number(values.rate),
      effectiveAt: values.effectiveAt ? new Date(values.effectiveAt).toISOString() : undefined,
    });
  });

  const openCreateCurrency = () => {
    setEditing(null);
    currencyForm.reset(currencyDefaults);
    setCurrencyFormOpen(true);
  };

  const openEditCurrency = (row: Currency) => {
    setEditing(row);
    currencyForm.reset({
      code: row.code,
      name: row.name,
      symbol: row.symbol ?? '',
      isBase: row.isBase,
      isActive: row.isActive,
    });
    setCurrencyFormOpen(true);
  };

  const openCreateRate = () => {
    rateForm.reset({
      ...rateDefaults,
      fromCurrency: currencies[0]?.code ?? '',
      toCurrency: currencies[1]?.code ?? '',
    });
    setRateFormOpen(true);
  };

  const currencyColumns: Column<Currency>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-medium">{row.code}</span>
          {row.isBase && (
            <Badge variant="aurora" className="gap-1">
              <Star className="h-3 w-3" /> Base
            </Badge>
          )}
        </div>
      ),
    },
    { key: 'name', header: 'Name', render: (row) => row.name },
    { key: 'symbol', header: 'Symbol', render: (row) => row.symbol ?? '—' },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) =>
        row.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="secondary">Inactive</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-40 text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={() => openEditCurrency(row)}>
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            disabled={row.isBase}
            onClick={() => setDeleteTarget(row)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const rateColumns: Column<ExchangeRate>[] = [
    {
      key: 'pair',
      header: 'Pair',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 font-mono text-sm">
          {row.fromCurrency} <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" /> {row.toCurrency}
        </span>
      ),
    },
    {
      key: 'rate',
      header: 'Rate',
      render: (row) => <span className="tabular-nums">{Number(row.rate).toLocaleString(undefined, { maximumFractionDigits: 8 })}</span>,
    },
    {
      key: 'effectiveAt',
      header: 'Effective',
      render: (row) => new Date(row.effectiveAt).toLocaleString(),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24 text-right',
      render: (row) => (
        <Button variant="ghost" size="icon" onClick={() => setRateTarget(row)} aria-label="Delete rate">
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Currencies &amp; FX</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Maintain multi-currency support and the exchange rates used to convert documents.
          </p>
        </div>
        <Button variant="aurora" onClick={openCreateCurrency}>
          <Plus className="h-4 w-4" /> New currency
        </Button>
      </div>

      <Panel title="Currencies" description={currencies.length ? `${currencies.length} configured` : undefined}>
        {currenciesQuery.isError && (
          <p className="mb-3 text-sm text-destructive">{toMessage(currenciesQuery.error)}</p>
        )}
        <DataTable
          columns={currencyColumns}
          rows={currencies}
          rowKey={(row) => row.id}
          loading={currenciesQuery.isPending}
          emptyMessage="No currencies yet. Add your base currency first."
          page={1}
          limit={currencies.length || 1}
          total={currencies.length}
          onPageChange={() => undefined}
        />
      </Panel>

      <Panel
        title="Exchange rates"
        description="Rates are quoted as units of the target currency per 1 unit of the source currency."
        action={
          <Button variant="outline" size="sm" onClick={openCreateRate} disabled={currencies.length < 2}>
            <Plus className="h-4 w-4" /> Add rate
          </Button>
        }
      >
        {ratesQuery.isError && <p className="mb-3 text-sm text-destructive">{toMessage(ratesQuery.error)}</p>}
        <DataTable
          columns={rateColumns}
          rows={rates}
          rowKey={(row) => row.id}
          loading={ratesQuery.isPending}
          emptyMessage="No exchange rates configured."
          page={1}
          limit={rates.length || 1}
          total={rates.length}
          onPageChange={() => undefined}
        />
      </Panel>

      <Panel title="Converter" description="Preview a conversion using the latest configured rate.">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <FormField label="From" htmlFor="convert-from" className="w-full sm:w-56">
            <SelectField
              id="convert-from"
              value={convertFrom || currencies[0]?.code || ''}
              onChange={setConvertFrom}
              options={currencyOptions}
              placeholder="Select currency"
            />
          </FormField>
          <FormField label="Amount" htmlFor="convert-amount" className="w-full sm:w-40">
            <Input
              id="convert-amount"
              type="number"
              min="0"
              value={convertAmount}
              onChange={(event) => setConvertAmount(event.target.value)}
            />
          </FormField>
          <div className="flex h-10 items-center justify-center px-2 text-muted-foreground">
            <ArrowRight className="h-4 w-4" />
          </div>
          <FormField label="To" htmlFor="convert-to" className="w-full sm:w-56">
            <SelectField
              id="convert-to"
              value={convertTo || currencies[1]?.code || ''}
              onChange={setConvertTo}
              options={currencyOptions}
              placeholder="Select currency"
            />
          </FormField>
          <ConverterResult
            from={convertFrom || currencies[0]?.code || ''}
            to={convertTo || currencies[1]?.code || ''}
            amount={Number(convertAmount) || 0}
          />
        </div>
      </Panel>

      <Dialog
        open={currencyFormOpen}
        onOpenChange={(open) => {
          setCurrencyFormOpen(open);
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Banknote className="h-5 w-5" /> {editing ? 'Edit currency' : 'New currency'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={submitCurrency} className="mt-2 grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Code" htmlFor="currency-code" error={currencyForm.formState.errors.code?.message}>
                <Input id="currency-code" maxLength={3} {...currencyForm.register('code')} />
              </FormField>
              <FormField label="Symbol" htmlFor="currency-symbol">
                <Input id="currency-symbol" maxLength={8} {...currencyForm.register('symbol')} />
              </FormField>
            </div>
            <FormField label="Name" htmlFor="currency-name" error={currencyForm.formState.errors.name?.message}>
              <Input id="currency-name" {...currencyForm.register('name')} />
            </FormField>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 rounded border-input" {...currencyForm.register('isBase')} />
                Base currency
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 rounded border-input" {...currencyForm.register('isActive')} />
                Active
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCurrencyFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveCurrency.isPending}>
                {editing ? 'Save changes' : 'Create currency'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={rateFormOpen} onOpenChange={(open) => setRateFormOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New exchange rate</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitRate} className="mt-2 grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="From" htmlFor="rate-from" error={rateForm.formState.errors.fromCurrency?.message}>
                <SelectField
                  id="rate-from"
                  value={rateForm.watch('fromCurrency')}
                  onChange={(value) => rateForm.setValue('fromCurrency', value)}
                  options={currencyOptions}
                  placeholder="Select currency"
                />
              </FormField>
              <FormField label="To" htmlFor="rate-to" error={rateForm.formState.errors.toCurrency?.message}>
                <SelectField
                  id="rate-to"
                  value={rateForm.watch('toCurrency')}
                  onChange={(value) => rateForm.setValue('toCurrency', value)}
                  options={currencyOptions}
                  placeholder="Select currency"
                />
              </FormField>
            </div>
            <FormField label="Rate" htmlFor="rate-value" error={rateForm.formState.errors.rate?.message}>
              <Input id="rate-value" type="number" step="0.00000001" min="0" {...rateForm.register('rate')} />
            </FormField>
            <FormField label="Effective at" htmlFor="rate-effective" hint="Defaults to now when left blank.">
              <Input id="rate-effective" type="datetime-local" {...rateForm.register('effectiveAt')} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRateFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveRate.isPending}>
                Save rate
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
        title="Delete currency"
        description={`This will permanently delete “${deleteTarget?.code ?? ''}”.`}
        busy={deleteCurrency.isPending}
        onConfirm={() => deleteTarget && deleteCurrency.mutate(deleteTarget.id)}
      />

      <ConfirmDialog
        open={Boolean(rateTarget)}
        onOpenChange={(open) => {
          if (!open) setRateTarget(null);
        }}
        title="Delete exchange rate"
        description={rateTarget ? `Remove the ${rateTarget.fromCurrency} → ${rateTarget.toCurrency} rate?` : ''}
        busy={deleteRate.isPending}
        onConfirm={() => rateTarget && deleteRate.mutate(rateTarget.id)}
      />
    </div>
  );
}

function ConverterResult({ from, to, amount }: { from: string; to: string; amount: number }) {
  const conversion = useQuery({
    queryKey: ['currencies', 'convert', from, to, amount],
    queryFn: () => currenciesApi.convert({ from, to, amount }),
    enabled: Boolean(from && to && from !== to && amount > 0),
    retry: false,
  });

  return (
    <div className="flex h-10 flex-1 items-center justify-end gap-2 px-1 text-sm">
      {conversion.isFetching && <span className="text-muted-foreground">Converting…</span>}
      {conversion.data?.data && !conversion.isFetching && (
        <span className="font-medium tabular-nums">
          {conversion.data.data.converted.toLocaleString()} {to}
          <span className="ml-2 text-xs text-muted-foreground">
            @ {conversion.data.data.rate.toLocaleString(undefined, { maximumFractionDigits: 8 })}
          </span>
        </span>
      )}
      {conversion.isError && !conversion.isFetching && (
        <span className="text-xs text-muted-foreground">{toMessage(conversion.error)}</span>
      )}
    </div>
  );
}
