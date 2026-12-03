import { useEffect, useRef } from 'react';
import { useTheme } from '@/providers/ThemeProvider';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  tw: number;
}

/**
 * Full-viewport, GPU-friendly ambient backdrop: layered aurora blobs, a fading
 * grid, a drifting particle field on canvas and a fine grain overlay.
 * Purely decorative — pointer-events are disabled at every layer.
 */
export function AuroraBackground({ variant = 'app' }: { variant?: 'app' | 'auth' }) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let raf = 0;
    let last = 0;
    let particles: Particle[] = [];

    // Cap the field to ~30fps — imperceptible for drifting motes, but half the
    // compositing work of a 60fps full-viewport canvas.
    const FRAME_MS = 1000 / 30;

    const rgba =
      theme === 'dark'
        ? ['148, 163, 255', '125, 211, 252', '110, 231, 183']
        : ['99, 91, 255', '56, 189, 248', '16, 185, 129'];

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const density = Math.min(Math.round((w * h) / 52000), 45);
      particles = Array.from({ length: density }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.16,
        vy: (Math.random() - 0.5) * 0.16,
        r: Math.random() * 1.6 + 0.4,
        a: Math.random() * 0.5 + 0.15,
        tw: Math.random() * Math.PI * 2,
      }));
    };

    const renderFrame = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.tw += 0.02;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
        const alpha = p.a * (0.55 + 0.45 * Math.sin(p.tw));
        const color = rgba[Math.floor(p.r) % rgba.length];
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color}, ${alpha})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (time: number) => {
      raf = window.requestAnimationFrame(tick);
      if (time - last < FRAME_MS) return;
      last = time;
      renderFrame();
    };

    resize();
    if (reduce) {
      renderFrame();
    } else {
      raf = window.requestAnimationFrame(tick);
    }
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [theme]);

  const isAuth = variant === 'auth';

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      {/* Aurora blobs — static positions (rasterised once); only opacity pulses,
          which is compositor-cheap and needs no re-blur. */}
      <div
        className="animate-aurora-breathe absolute -left-[12%] -top-[16%] h-[40vw] w-[40vw] rounded-full blur-[80px]"
        style={{ background: 'radial-gradient(circle, hsl(var(--aurora-iris) / 0.55), transparent 62%)' }}
      />
      <div
        className="animate-aurora-breathe absolute -right-[10%] top-[4%] h-[34vw] w-[34vw] rounded-full blur-[80px]"
        style={{
          background: 'radial-gradient(circle, hsl(var(--aurora-cyan) / 0.5), transparent 62%)',
          animationDelay: '-5s',
        }}
      />
      <div
        className="animate-aurora-breathe absolute bottom-[-18%] left-[22%] h-[36vw] w-[36vw] rounded-full blur-[90px]"
        style={{
          background: 'radial-gradient(circle, hsl(var(--aurora-emerald) / 0.42), transparent 62%)',
          animationDelay: '-9s',
        }}
      />
      <div
        className="animate-aurora-breathe absolute bottom-[-8%] right-[6%] h-[28vw] w-[28vw] rounded-full blur-[80px]"
        style={{
          background: 'radial-gradient(circle, hsl(var(--aurora-magenta) / 0.4), transparent 62%)',
          animationDelay: '-2s',
        }}
      />

      {/* Grid + particles */}
      <div className="absolute inset-0 bg-grid bg-grid-fade opacity-70" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-70" />

      {/* Vignette + grain */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 120% 80% at 50% 0%, transparent 40%, hsl(var(--background)) 100%)' }}
      />
      <div className="absolute inset-0 bg-noise opacity-[0.05]" />

      {/* Auth backdrop gets an extra scanning light beam */}
      {isAuth && (
        <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden">
          <div
            className="absolute left-1/2 h-40 w-[120%] -translate-x-1/2 animate-scan blur-2xl"
            style={{ background: 'linear-gradient(180deg, transparent, hsl(var(--aurora-iris) / 0.16), transparent)' }}
          />
        </div>
      )}
    </div>
  );
}
