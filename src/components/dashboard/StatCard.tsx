import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CountUp } from '@/components/fx/CountUp';
import { Sparkline } from '@/components/fx/Sparkline';
import { SpotlightCard } from '@/components/fx/SpotlightCard';

interface StatCardProps {
  label: string;
  value: string;
  numeric?: number;
  format?: (value: number) => string;
  hint?: string;
  icon: LucideIcon;
  tone?: 'primary' | 'emerald' | 'amber' | 'indigo' | 'cyan';
  spark?: number[];
  index?: number;
}

const TONES = {
  primary: { chip: 'text-primary', ring: 'bg-primary/12', spark: 'hsl(var(--aurora-iris))' },
  indigo: { chip: 'text-indigo-500 dark:text-indigo-400', ring: 'bg-indigo-500/12', spark: 'hsl(var(--aurora-iris))' },
  emerald: { chip: 'text-emerald-600 dark:text-emerald-400', ring: 'bg-emerald-500/12', spark: 'hsl(var(--aurora-emerald))' },
  amber: { chip: 'text-amber-600 dark:text-amber-400', ring: 'bg-amber-500/12', spark: 'hsl(38 92% 55%)' },
  cyan: { chip: 'text-cyan-600 dark:text-cyan-400', ring: 'bg-cyan-500/12', spark: 'hsl(var(--aurora-cyan))' },
} as const;

export function StatCard({
  label,
  value,
  numeric,
  format,
  hint,
  icon: Icon,
  tone = 'primary',
  spark,
  index = 0,
}: StatCardProps) {
  const t = TONES[tone];

  return (
    <SpotlightCard
      className="animate-fade-up rounded-xl border border-border/70 bg-card/90 p-5 shadow-panel transition-transform duration-300 hover:-translate-y-0.5"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="relative z-[2] flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
          <p className="stat-numeral mt-3 truncate font-display text-2xl font-semibold tracking-tight">
            {numeric != null && format ? <CountUp value={numeric} format={format} /> : value}
          </p>
          {hint && <p className="mt-1.5 truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', t.ring, t.chip)}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>
      {spark && spark.length > 1 && (
        <div className="relative z-[2] mt-3">
          <Sparkline data={spark} color={t.spark} />
        </div>
      )}
    </SpotlightCard>
  );
}
