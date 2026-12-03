import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'group relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_1px_0_0_hsl(0_0%_100%/0.15)_inset,0_10px_30px_-12px_hsl(var(--primary)/0.8)] hover:shadow-[0_1px_0_0_hsl(0_0%_100%/0.2)_inset,0_16px_40px_-12px_hsl(var(--primary)/0.9)] hover:brightness-110',
        aurora:
          'text-white shadow-[0_10px_36px_-12px_hsl(var(--aurora-iris)/0.9)] bg-[linear-gradient(110deg,hsl(var(--aurora-iris)),hsl(var(--aurora-cyan)))] bg-[length:200%_100%] hover:bg-[position:100%_0] [transition:background-position_.6s_ease,box-shadow_.3s_ease]',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        outline:
          'border border-border bg-card/70 text-foreground hover:border-primary/40 hover:bg-accent/60 hover:text-accent-foreground',
        ghost: 'text-foreground/80 hover:bg-accent/60 hover:text-accent-foreground',
        destructive:
          'bg-destructive text-destructive-foreground shadow-[0_10px_30px_-14px_hsl(var(--destructive)/0.9)] hover:bg-destructive/90',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3 text-xs',
        lg: 'h-11 rounded-lg px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Component = asChild ? Slot : 'button';
    return (
      <Component
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
