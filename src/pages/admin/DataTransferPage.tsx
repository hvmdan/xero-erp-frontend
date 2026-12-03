import { useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Download, FileDown, FileUp, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { importExportApi, type ImportEntity, type ImportResult } from '@/lib/api/importExport';
import { toMessage } from '@/lib/api/client';
import { Panel } from '@/components/dashboard/Panel';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const ENTITY_LABELS: Record<string, string> = {
  customers: 'Customers',
  suppliers: 'Suppliers',
  products: 'Products',
};

export function DataTransferPage() {
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busyEntity, setBusyEntity] = useState<ImportEntity | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const entities = useQuery({ queryKey: ['import-export-entities'], queryFn: () => importExportApi.entities() });

  const exportMutation = useMutation({
    mutationFn: (entity: ImportEntity) => importExportApi.exportEntity(entity),
    onSuccess: () => toast.success('Export started — check your downloads.'),
    onError: (error) => toast.error(toMessage(error)),
  });

  const templateMutation = useMutation({
    mutationFn: (entity: ImportEntity) => importExportApi.downloadTemplate(entity),
    onError: (error) => toast.error(toMessage(error)),
  });

  const importMutation = useMutation({
    mutationFn: ({ entity, file }: { entity: ImportEntity; file: File }) =>
      importExportApi.importEntity(entity, file),
    onSuccess: (response, variables) => {
      setResult(response.data);
      setBusyEntity(null);
      if (response.data.failed === 0) {
        toast.success(`Imported ${variables.entity}: ${response.data.created + response.data.updated} row(s).`);
      } else {
        toast.warning(`Imported with ${response.data.failed} error(s).`);
      }
    },
    onError: (error) => {
      setBusyEntity(null);
      toast.error(toMessage(error));
    },
  });

  const handleFile = (entity: ImportEntity, file?: File) => {
    if (!file) return;
    setBusyEntity(entity);
    importMutation.mutate({ entity, file });
  };

  const rows = entities.data?.data ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Import / Export</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Move data in and out of your workspace using CSV. Imports match existing records by code (or SKU) and
          update them in place.
        </p>
      </div>

      {entities.isError && <p className="text-sm text-destructive">{toMessage(entities.error)}</p>}

      <Panel title="Data sets" description="Download a template, export current data, or upload a file to import.">
        <div className="divide-y divide-border">
          {rows.map((entity) => (
            <div
              key={entity}
              className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileDown className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">{ENTITY_LABELS[entity] ?? entity}</p>
                  <p className="text-xs text-muted-foreground">CSV · match by {entity === 'products' ? 'SKU' : 'code'}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => templateMutation.mutate(entity)}>
                  <Download className="h-4 w-4" /> Template
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={exportMutation.isPending}
                  onClick={() => exportMutation.mutate(entity)}
                >
                  <FileDown className="h-4 w-4" /> Export
                </Button>
                <input
                  ref={(element) => {
                    inputs.current[entity] = element;
                  }}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(event) => {
                    handleFile(entity, event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
                <Button
                  variant="aurora"
                  size="sm"
                  disabled={importMutation.isPending && busyEntity === entity}
                  onClick={() => inputs.current[entity]?.click()}
                >
                  <Upload className="h-4 w-4" />
                  {importMutation.isPending && busyEntity === entity ? 'Importing…' : 'Import'}
                </Button>
              </div>
            </div>
          ))}
          {!entities.isPending && rows.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No importable data sets.</p>
          )}
        </div>
      </Panel>

      <Panel title="Import format">
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>The first row must contain column headers matching the template.</li>
          <li>
            Customers and suppliers are matched by <Badge variant="outline">Code</Badge>; products by{' '}
            <Badge variant="outline">Sku</Badge>.
          </li>
          <li>Existing matches are updated; new rows are created.</li>
          <li>Up to 10&nbsp;MB per file.</li>
        </ul>
      </Panel>

      <Dialog open={Boolean(result)} onOpenChange={(open) => !open && setResult(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileUp className="h-5 w-5" /> Import summary
            </DialogTitle>
          </DialogHeader>
          {result && (
            <div className="mt-2 space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">Total {result.total}</Badge>
                <Badge variant="success">Created {result.created}</Badge>
                <Badge variant="default">Updated {result.updated}</Badge>
                {result.failed > 0 && <Badge variant="destructive">Failed {result.failed}</Badge>}
              </div>
              {result.errors.length > 0 && (
                <div className="max-h-72 overflow-auto rounded-lg border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Error</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.errors.map((error, index) => (
                        <tr key={`${error.row}-${index}`} className="border-t border-border">
                          <td className="px-3 py-2 tabular-nums">{error.row}</td>
                          <td className="px-3 py-2 text-destructive">{error.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
