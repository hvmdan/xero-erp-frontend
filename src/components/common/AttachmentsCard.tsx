import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Paperclip, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { attachmentsApi, type Attachment } from '@/lib/api/attachments';
import { toMessage } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/dashboard/Panel';
import { formatRelativeTime } from '@/lib/utils';

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

/** Reusable attachment manager for any entity (invoice, purchase order, …). */
export function AttachmentsCard({ entityType, entityId }: { entityType: string; entityId: string }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const queryKey = ['attachments', entityType, entityId];

  const list = useQuery({
    queryKey,
    queryFn: () => attachmentsApi.list({ entityType, entityId, limit: 100 }),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => attachmentsApi.upload(entityType, entityId, file),
    onSuccess: () => {
      toast.success('File uploaded.');
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => attachmentsApi.remove(id),
    onSuccess: () => {
      toast.success('Attachment removed.');
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const items = list.data?.data ?? [];

  const handleDownload = async (attachment: Attachment) => {
    setDownloading(attachment.id);
    try {
      await attachmentsApi.download(attachment);
    } catch (error) {
      toast.error(toMessage(error));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) uploadMutation.mutate(file);
          event.target.value = '';
        }}
      />
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {items.length} file{items.length === 1 ? '' : 's'}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploadMutation.isPending}
        >
          <Upload className="h-4 w-4" /> {uploadMutation.isPending ? 'Uploading…' : 'Upload'}
        </Button>
      </div>

      {list.isPending ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : list.isError ? (
        <p className="text-sm text-destructive">{toMessage(list.error)}</p>
      ) : items.length === 0 ? (
        <EmptyState compact message="No files attached yet." />
      ) : (
        <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
          {items.map((attachment) => (
            <li key={attachment.id} className="flex items-center gap-3 px-3 py-2.5">
              <Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{attachment.fileName}</p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(attachment.size)} · {formatRelativeTime(attachment.createdAt)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => handleDownload(attachment)}
                disabled={downloading === attachment.id}
                aria-label="Download attachment"
              >
                <Download className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => removeMutation.mutate(attachment.id)}
                disabled={removeMutation.isPending}
                aria-label="Delete attachment"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
