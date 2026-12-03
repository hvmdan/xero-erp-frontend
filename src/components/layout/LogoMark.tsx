import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'h-9 w-9 rounded-lg text-sm',
  md: 'h-10 w-10 rounded-xl text-base',
  lg: 'h-12 w-12 rounded-xl text-lg',
} as const;

/** Aurora gradient brand mark with a soft pulsing halo. */
export function LogoMark({ className, size = 'md' }: { className?: string; size?: keyof typeof SIZES }) {
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', SIZES[size], className)}>
      <span className="absolute inset-0 animate-pulse-ring rounded-[inherit] bg-aurora-iris/45" />
      <span className="relative flex h-full w-full items-center justify-center rounded-[inherit] bg-[linear-gradient(135deg,hsl(var(--aurora-iris)),hsl(var(--aurora-cyan)))] font-display font-bold tracking-tight text-white shadow-glow-sm">
        X
      </span>
    </span>
  );
}
