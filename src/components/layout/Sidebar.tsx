import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, LogOut, Sparkles } from 'lucide-react';
import { navigation } from '@/config/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { cn, initials } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { LogoMark } from './LogoMark';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, hasPermission, logout } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<string[]>([]);

  const groups = navigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.permission || hasPermission(item.permission)),
    }))
    .filter((group) => group.items.length > 0);

  const toggleGroup = (label: string) =>
    setCollapsed((current) =>
      current.includes(label) ? current.filter((item) => item !== label) : [...current, label],
    );

  return (
    <div className="relative flex h-full flex-col overflow-hidden border-r border-sidebar-border/80 bg-sidebar/95 text-sidebar-foreground">
      {/* ambient glow inside the rail */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-16 top-0 h-56 w-56 rounded-full opacity-60 blur-3xl"
        style={{ background: 'radial-gradient(circle, hsl(var(--sidebar-accent) / 0.35), transparent 70%)' }}
      />

      <div className="relative flex h-16 shrink-0 items-center gap-3 px-5">
        <LogoMark size="sm" />
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold tracking-tight">Xero ERP</p>
          <p className="flex items-center gap-1 truncate text-[11px] text-sidebar-muted">
            <Sparkles className="h-3 w-3 text-sidebar-accent" /> ERP Console
          </p>
        </div>
      </div>

      <div className="mx-4 h-px shrink-0 bg-gradient-to-r from-transparent via-sidebar-border to-transparent" />

      <nav className="scrollbar-thin relative flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {groups.map((group) => {
          const isCollapsed = collapsed.includes(group.labelKey);
          return (
            <div key={group.labelKey}>
              <button
                type="button"
                onClick={() => toggleGroup(group.labelKey)}
                className="mb-1.5 flex w-full items-center justify-between px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-muted transition-colors hover:text-sidebar-foreground"
              >
                <span>{t(group.labelKey)}</span>
                <ChevronDown
                  className={cn('h-3.5 w-3.5 transition-transform duration-200', isCollapsed && '-rotate-90')}
                />
              </button>
              {!isCollapsed && (
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const active = location.pathname === item.path;
                    const Icon = item.icon;
                    const label = t(item.labelKey);
                    return (
                      <li key={item.path}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <NavLink
                              to={item.path}
                              onClick={onNavigate}
                              className={cn(
                                'group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all duration-200',
                                active
                                  ? 'text-white'
                                  : 'text-sidebar-muted hover:bg-white/[0.06] hover:text-sidebar-foreground',
                              )}
                            >
                              {active && (
                                <>
                                  <span className="absolute inset-0 rounded-lg bg-[linear-gradient(90deg,hsl(var(--sidebar-accent)/0.22),hsl(var(--sidebar-accent)/0.02))]" />
                                  <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-sidebar-accent shadow-[0_0_12px_hsl(var(--sidebar-accent))]" />
                                </>
                              )}
                              <Icon
                                className={cn(
                                  'relative h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:scale-110',
                                  active && 'text-sidebar-accent',
                                )}
                              />
                              <span className="relative truncate">{label}</span>
                            </NavLink>
                          </TooltipTrigger>
                          <TooltipContent side="right">{label}</TooltipContent>
                        </Tooltip>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      <div className="mx-4 h-px shrink-0 bg-gradient-to-r from-transparent via-sidebar-border to-transparent" />
      <div className="relative flex items-center gap-3 px-4 py-3">
        <Avatar className="h-9 w-9 ring-1 ring-sidebar-accent/40">
          <AvatarFallback className="bg-[linear-gradient(135deg,hsl(var(--aurora-iris)/0.35),hsl(var(--aurora-cyan)/0.3))] text-slate-50">
            {initials(user?.firstName, user?.lastName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold">
            {user ? `${user.firstName} ${user.lastName}` : 'Account'}
          </p>
          <p className="truncate text-[11px] text-sidebar-muted">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          aria-label="Sign out"
          className="rounded-md p-1.5 text-sidebar-muted transition-colors hover:bg-white/[0.06] hover:text-sidebar-foreground"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
