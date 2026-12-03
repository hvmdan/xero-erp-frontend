import { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  value: number;
  format?: (value: number) => string;
  duration?: number;
}

/**
 * Animates a number toward its target with an ease-out cubic curve.
 * Re-runs smoothly whenever `value` changes; respects reduced-motion.
 */
export function CountUp({ value, format, duration = 1100 }: CountUpProps) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (!Number.isFinite(value)) {
      setDisplay(value);
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }
    const origin = fromRef.current;
    if (origin === value) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(origin + (value - origin) * eased);
      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{format ? format(display) : Math.round(display).toLocaleString()}</>;
}
