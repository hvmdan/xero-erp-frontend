import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/providers/ThemeProvider';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="group relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="relative h-[18px] w-[18px]">
        <Sun
          className={
            'absolute inset-0 h-[18px] w-[18px] transition-all duration-300 ' +
            (isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0')
          }
        />
        <Moon
          className={
            'absolute inset-0 h-[18px] w-[18px] transition-all duration-300 ' +
            (isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100')
          }
        />
      </span>
    </button>
  );
}
