import { forwardRef, useCallback, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

/**
 * Container that tracks the cursor and exposes `--mx` / `--my` custom
 * properties, powering the `.spotlight` radial highlight in index.css.
 */
export const SpotlightCard = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, onMouseMove, ...props }, ref) => {
    const handleMove = useCallback(
      (event: React.MouseEvent<HTMLDivElement>) => {
        const target = event.currentTarget;
        const rect = target.getBoundingClientRect();
        target.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        target.style.setProperty('--my', `${event.clientY - rect.top}px`);
        onMouseMove?.(event);
      },
      [onMouseMove],
    );

    return (
      <div
        ref={ref}
        onMouseMove={handleMove}
        className={cn('spotlight glow-card', className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);
SpotlightCard.displayName = 'SpotlightCard';
