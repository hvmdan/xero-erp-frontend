import { Lottie } from 'lottie-react';
import orbAnimation from '@/assets/lottie/aurora-orb.json';
import { cn } from '@/lib/utils';

/**
 * Ambient Lottie graphic (pulsing Aurora rings) rendered from a locally
 * authored animation — no external asset or licence dependency.
 */
export function LottieOrb({ className, opacity = 1 }: { className?: string; opacity?: number }) {
  return (
    <div className={cn('pointer-events-none select-none', className)} style={{ opacity }} aria-hidden>
      <Lottie src={orbAnimation} loop autoplay className="h-full w-full" />
    </div>
  );
}
