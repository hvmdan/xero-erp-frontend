import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Eye, EyeOff, ShieldCheck, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/providers/AuthProvider';
import { toMessage } from '@/lib/api/client';
import { isTwoFactorChallenge } from '@/lib/api/types';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { LogoMark } from '@/components/layout/LogoMark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
  tenantSlug: z.string().trim().optional(),
});

const twoFactorSchema = z.object({
  code: z.string().trim().min(6, 'Enter the 6-digit code.'),
});

type LoginForm = z.infer<typeof loginSchema>;
type TwoFactorForm = z.infer<typeof twoFactorSchema>;

const HIGHLIGHTS = [
  { icon: Building2, label: 'Multi-tenant data isolation' },
  { icon: ShieldCheck, label: 'Role-based access control' },
  { icon: Sparkles, label: 'Live operational insight' },
];

export function LoginPage() {
  const { login, completeTwoFactor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', tenantSlug: '' },
  });

  const {
    register: register2fa,
    handleSubmit: handleSubmit2fa,
    formState: { errors: errors2fa, isSubmitting: isSubmitting2fa },
  } = useForm<TwoFactorForm>({ resolver: zodResolver(twoFactorSchema), defaultValues: { code: '' } });

  const finishLogin = (emailVerified: boolean) => {
    if (!emailVerified) {
      toast.info('Verify your email to unlock all modules.');
      navigate('/verify-email', { replace: true });
      return;
    }
    const target = (location.state as { from?: string } | null)?.from ?? '/dashboard';
    navigate(target, { replace: true });
  };

  const onSubmit = async (values: LoginForm) => {
    try {
      const result = await login({
        email: values.email,
        password: values.password,
        tenantSlug: values.tenantSlug || undefined,
      });
      if (isTwoFactorChallenge(result)) {
        setChallengeToken(result.challengeToken);
        return;
      }
      finishLogin(result.emailVerified);
    } catch (error) {
      toast.error(toMessage(error));
    }
  };

  const onVerify = async (values: TwoFactorForm) => {
    if (!challengeToken) return;
    try {
      const result = await completeTwoFactor(challengeToken, values.code);
      finishLogin(result.emailVerified);
    } catch (error) {
      toast.error(toMessage(error));
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      <AuroraBackground variant="auth" />

      <div className="relative z-10 grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden flex-col justify-between p-12 lg:flex xl:p-16">
          <div className="animate-fade-up flex items-center gap-3">
            <LogoMark size="md" />
            <div>
              <p className="font-display text-sm font-semibold tracking-tight">Xero ERP</p>
              <p className="text-xs text-muted-foreground">ERP Console</p>
            </div>
          </div>

          <div className="max-w-lg space-y-7">
            <span className="chip animate-delay-1 animate-fade-up">
              <Sparkles className="text-aurora-iris h-3.5 w-3.5" />
              One platform for the whole operation
            </span>
            <h2 className="animate-fade-up animate-delay-2 font-display text-4xl font-semibold leading-[1.08] tracking-tight xl:text-[3.25rem]">
              Run trading, finance
              <br />
              <span className="aurora-text">and people as one.</span>
            </h2>
            <p className="animate-fade-up animate-delay-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              Customers, inventory, sales, purchasing, accounting, manufacturing and payroll —
              connected in a single, permission-aware workspace.
            </p>
            <ul className="animate-fade-up animate-delay-4 space-y-3 text-sm">
              {HIGHLIGHTS.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3">
                  <span className="text-aurora-iris border-border/70 bg-card/70 flex h-9 w-9 items-center justify-center rounded-xl border">
                    <Icon className="h-4 w-4" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Xero ERP</p>
        </aside>

        <main className="relative flex items-center justify-center px-6 py-12">
          <div className="absolute right-4 top-4 z-10">
            <ThemeToggle />
          </div>

          <div className="animate-fade-up glass-strong shadow-float w-full max-w-[404px] rounded-2xl p-7">
            <div className="mb-8">
              <div className="mb-6 lg:hidden">
                <LogoMark size="md" />
              </div>
              <h1 className="font-display text-2xl font-semibold tracking-tight">
                {challengeToken ? 'Two-factor verification' : 'Welcome back'}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {challengeToken
                  ? 'Enter the 6-digit code from your authenticator app.'
                  : 'Sign in to continue to your workspace.'}
              </p>
            </div>

            {challengeToken ? (
              <form onSubmit={handleSubmit2fa(onVerify)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="code">Authentication code</Label>
                  <Input
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="123456"
                    autoFocus
                    {...register2fa('code')}
                  />
                  {errors2fa.code && <p className="text-xs text-destructive">{errors2fa.code.message}</p>}
                  <p className="text-xs text-muted-foreground">
                    Lost your device? Enter one of your recovery codes instead.
                  </p>
                </div>

                <Button type="submit" variant="aurora" className="w-full" disabled={isSubmitting2fa}>
                  {isSubmitting2fa ? <Spinner /> : null}
                  {isSubmitting2fa ? 'Verifying…' : 'Verify'}
                  {!isSubmitting2fa && <ShieldCheck className="h-4 w-4" />}
                </Button>

                <button
                  type="button"
                  className="w-full text-center text-xs text-muted-foreground hover:text-foreground hover:underline"
                  onClick={() => setChallengeToken(null)}
                >
                  Back to sign in
                </button>
              </form>
            ) : (
              <>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Work email</Label>
                    <Input id="email" type="email" autoComplete="username" placeholder="you@company.com" {...register('email')} />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                    </div>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        className="pr-10"
                        {...register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tenantSlug">
                      Tenant slug <span className="font-normal text-muted-foreground">(if shared email)</span>
                    </Label>
                    <Input id="tenantSlug" placeholder="acme" {...register('tenantSlug')} />
                    {errors.tenantSlug && <p className="text-xs text-destructive">{errors.tenantSlug.message}</p>}
                  </div>

                  <Button type="submit" variant="aurora" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? <Spinner /> : null}
                    {isSubmitting ? 'Signing in…' : 'Sign in'}
                    {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                  </Button>
                </form>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <button type="button" className="hover:text-foreground hover:underline" onClick={() => navigate('/forgot-password')}>
                    Forgot password?
                  </button>
                  <button type="button" className="hover:text-foreground hover:underline" onClick={() => navigate('/register')}>
                    Create a workspace
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
