import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  ChevronsUpDown,
  ClipboardList,
  Factory,
  FileText,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingCart,
  Truck,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { allNavItems } from '@/config/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { searchApi } from '@/lib/api/search';
import { cn, initials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ThemeToggle } from './ThemeToggle';
import { NotificationBell } from './NotificationBell';
import { LanguageSwitcher } from './LanguageSwitcher';

const HIT_ICON: Record<string, LucideIcon> = {
  customer: Building2,
  supplier: Truck,
  product: Package,
  'sales-order': ShoppingCart,
  'sales-invoice': FileText,
  'purchase-order': ClipboardList,
  employee: Users,
  'work-order': Factory,
};

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const title = useMemo(() => {
    const item = allNavItems.find((navItem) => navItem.path === location.pathname);
    return item ? t(item.labelKey) : t('header.workspace');
  }, [location.pathname, t]);

  const term = query.trim();
  const deferredTerm = useDeferredValue(term);

  const moduleResults = useMemo(() => {
    const needle = term.toLowerCase();
    return (
      needle
        ? allNavItems.filter((item) => t(item.labelKey).toLowerCase().includes(needle))
        : allNavItems
    ).slice(0, 8);
  }, [term, t]);

  const entitySearch = useQuery({
    queryKey: ['global-search', deferredTerm],
    queryFn: () => searchApi.search(deferredTerm, 5),
    enabled: searchOpen && deferredTerm.length >= 2,
    staleTime: 15000,
    retry: false,
  });

  const groups = entitySearch.data?.data ?? [];
  const firstHit = groups[0]?.hits[0];

  const open = (path: string) => {
    navigate(path);
    setSearchOpen(false);
    setQuery('');
  };

  const handleLogout = async () => {
    await logout();
    toast.success('You have been signed out.');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/60 bg-card/90 px-4 lg:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMenu} aria-label="Open navigation">
        <Menu className="h-5 w-5" />
      </Button>

      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aurora-emerald opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-aurora-emerald" />
          </span>
          {t('header.tagline')}
        </p>
        <h1 className="truncate font-display text-base font-semibold tracking-tight">{title}</h1>
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <Button
          variant="outline"
          onClick={() => {
            setQuery('');
            setSearchOpen(true);
          }}
          className="hidden h-9 w-56 justify-start gap-2 rounded-lg text-muted-foreground sm:flex"
        >
          <Search className="h-4 w-4" />
          <span className="truncate text-sm">{t('header.searchEverything')}</span>
          <kbd className="ml-auto rounded border border-border/80 bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium">⌘K</kbd>
        </Button>
        <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => setSearchOpen(true)} aria-label={t('common.search')}>
          <Search className="h-[18px] w-[18px]" />
        </Button>

        <LanguageSwitcher />

        <ThemeToggle />

        <NotificationBell />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                'flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              )}
            >
              <Avatar className="h-8 w-8 ring-1 ring-primary/30">
                <AvatarFallback>{initials(user?.firstName, user?.lastName)}</AvatarFallback>
              </Avatar>
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="px-2 py-2">
              <p className="truncate text-sm font-semibold">{user ? `${user.firstName} ${user.lastName}` : 'Account'}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/profile')}>
              <UserRound className="h-4 w-4" /> {t('header.userProfile')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={() => void handleLogout()}>
              <LogOut className="h-4 w-4" /> {t('common.signOut')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="top-[20%] max-w-xl translate-y-0 p-0">
          <DialogHeader className="border-b border-border/60 px-5 py-4">
            <DialogTitle>{t('header.search')}</DialogTitle>
            <DialogDescription>{t('header.searchHint')}</DialogDescription>
          </DialogHeader>
          <div className="p-4">
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('header.searchPlaceholder')}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  if (moduleResults[0]) open(moduleResults[0].path);
                  else if (firstHit) open(firstHit.url);
                }
              }}
            />
            <div className="mt-3 max-h-80 space-y-3 overflow-y-auto scrollbar-thin">
              {moduleResults.length > 0 && (
                <div>
                  <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t('header.modules')}</p>
                  <div className="space-y-1">
                    {moduleResults.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => open(item.path)}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent/70"
                        >
                          <Icon className="h-4 w-4 text-muted-foreground" />
                          {t(item.labelKey)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {groups.map((group) => (
                <div key={group.type}>
                  <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.hits.map((hit) => {
                      const Icon = HIT_ICON[hit.type] ?? Search;
                      return (
                        <button
                          key={`${hit.type}-${hit.id}`}
                          type="button"
                          onClick={() => open(hit.url)}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-accent/70"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{hit.title}</span>
                            {hit.subtitle && (
                              <span className="block truncate text-xs text-muted-foreground">{hit.subtitle}</span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {term.length < 2 && moduleResults.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">{t('header.noMatches', { term: query })}</p>
              )}
              {deferredTerm.length >= 2 && !entitySearch.isFetching && groups.length === 0 && (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  {t('header.noRecords', { term: deferredTerm })}
                </p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
