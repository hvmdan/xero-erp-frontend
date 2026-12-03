import { useId, useMemo } from 'react';
import { cn } from '@/lib/utils';

interface SparklineProps {
  data: number[];
  className?: string;
  color?: string;
}

/** Compact inline SVG trend line with a soft gradient fill. */
export function Sparkline({ data, className, color = 'hsl(var(--aurora-cyan))' }: SparklineProps) {
  const id = useId().replace(/:/g, '');
  const width = 120;
  const height = 38;
  const pad = 4;

  const { line, area } = useMemo(() => {
    if (data.length < 2) return { line: '', area: '' };
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const stepX = (width - pad * 2) / (data.length - 1);
    const points = data.map((value, index) => {
      const x = pad + index * stepX;
      const y = height - pad - ((value - min) / span) * (height - pad * 2);
      return [x, y] as const;
    });
    const linePath = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${(width - pad).toFixed(1)},${height} L${pad},${height} Z`;
    return { line: linePath, area: areaPath };
  }, [data]);

  if (!line) return null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn('h-9 w-full', className)}
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
