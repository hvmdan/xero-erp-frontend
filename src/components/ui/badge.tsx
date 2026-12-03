import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-primary/25 bg-primary/12 text-primary',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'border-border text-foreground',
        success: 'border-emerald-500/25 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
        warning: 'border-amber-500/25 bg-amber-500/12 text-amber-600 dark:text-amber-400',
        destructive: 'border-destructive/25 bg-destructive/12 text-destructive',
        aurora: 'border-transparent bg-[linear-gradient(110deg,hsl(var(--aurora-iris)/0.18),hsl(var(--aurora-cyan)/0.18))] text-primary',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
