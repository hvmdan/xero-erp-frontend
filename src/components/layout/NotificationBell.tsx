import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  Inbox,
  Trash2,
  XCircle,
} from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { getAccessToken, getApiBaseUrl, toMessage } from '@/lib/api/client';
import {
  notificationsApi,
  type AppNotification,
  type NotificationLevel,
} from '@/lib/api/notifications';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const LEVEL_ICON: Record<NotificationLevel, typeof Info> = {
  INFO: Info,
  SUCCESS: CheckCircle2,
  WARNING: AlertTriangle,
  ERROR: XCircle,
};

const LEVEL_CLASS: Record<NotificationLevel, string> = {
  INFO: 'text-sky-500',
  SUCCESS: 'text-emerald-500',
  WARNING: 'text-amber-500',
  ERROR: 'text-destructive',
};

export function NotificationBell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const unread = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => notificationsApi.unreadCount(),
    refetchInterval: 60000,
  });

  const list = useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => notificationsApi.list({ limit: 20 }),
    enabled: open,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: invalidate,
  });

  const markAllRead = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => notificationsApi.remove(id),
    onSuccess: invalidate,
  });

  // Real-time stream: server-sent events push new notifications as they happen.
  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    const source = new EventSource(`${getApiBaseUrl()}/notifications/stream?token=${encodeURIComponent(token)}`);
    source.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as { type?: string };
        if (payload.type === 'notification') invalidate();
      } catch {
        // Ignore malformed frames.
      }
    };
    return () => source.close();
  }, []);

  const unreadCount = unread.data?.data.unread ?? 0;

  const handleOpen = (notification: AppNotification) => {
    if (!notification.readAt) markRead.mutate(notification.id);
    if (notification.link) {
      navigate(notification.link);
      setOpen(false);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setOpen(true)}
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="bg-destructive absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[16%] max-w-lg translate-y-0 p-0">
          <DialogHeader className="border-b border-border/60 px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <DialogTitle className="flex items-center gap-2 text-base">
                  Notifications
                  {unreadCount > 0 && <Badge variant="secondary">{unreadCount} new</Badge>}
                </DialogTitle>
                <DialogDescription className="mt-1">
                  Real-time operational alerts and updates.
                </DialogDescription>
              </div>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => markAllRead.mutate()}
                  disabled={markAllRead.isPending}
                >
                  <CheckCheck className="h-4 w-4" /> Mark all read
                </Button>
              )}
            </div>
          </DialogHeader>

          <div className="scrollbar-thin max-h-[26rem] overflow-y-auto p-2">
            {list.isPending ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-16 w-full rounded-lg" />
                ))}
              </div>
            ) : list.isError ? (
              <p className="py-10 text-center text-sm text-destructive">{toMessage(list.error)}</p>
            ) : (list.data?.data.length ?? 0) === 0 ? (
              <div className="flex flex-col items-center gap-2 py-14 text-center">
                <Inbox className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">You're all caught up.</p>
              </div>
            ) : (
              list.data?.data.map((notification) => {
                const Icon = LEVEL_ICON[notification.level];
                return (
                  <div
                    key={notification.id}
                    className={cn(
                      'group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-accent/60',
                      !notification.readAt && 'bg-accent/30',
                    )}
                  >
                    <button
                      type="button"
                      className="flex flex-1 items-start gap-3 text-left"
                      onClick={() => handleOpen(notification)}
                    >
                      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', LEVEL_CLASS[notification.level])} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={cn('truncate text-sm', !notification.readAt && 'font-semibold')}>
                            {notification.title}
                          </span>
                          {!notification.readAt && <span className="bg-primary h-1.5 w-1.5 shrink-0 rounded-full" />}
                        </span>
                        {notification.body && (
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {notification.body}
                          </span>
                        )}
                        <span className="mt-1 block text-[11px] text-muted-foreground">
                          {formatRelativeTime(notification.createdAt)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="mt-0.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                      onClick={() => remove.mutate(notification.id)}
                      aria-label="Delete notification"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
