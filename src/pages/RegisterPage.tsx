import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/providers/AuthProvider';
import { toMessage } from '@/lib/api/client';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

const schema = z.object({
  tenantName: z.string().trim().min(2, 'Workspace name is required.'),
  tenantSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and hyphens.')
    .optional()
    .or(z.literal('')),
  firstName: z.string().trim().min(1, 'First name is required.'),
  lastName: z.string().trim().min(1, 'Last name is required.'),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'At least 8 characters.')
    .regex(/[a-z]/, 'Include a lowercase letter.')
    .regex(/[A-Z]/, 'Include an uppercase letter.')
    .regex(/\d/, 'Include a number.'),
});

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { tenantSlug: '' } });

  const onSubmit = async (values: FormValues) => {
    try {
      const result = await registerAccount({
        tenantName: values.tenantName,
        tenantSlug: values.tenantSlug || undefined,
        email: values.email,
        password: values.password,
        firstName: values.firstName,
        lastName: values.lastName,
      });
      if (!result.emailVerified) {
        toast.info('Workspace created. Verify your email to unlock all modules.');
        navigate('/verify-email', { replace: true });
        return;
      }
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(toMessage(error));
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 py-12">
      <AuroraBackground variant="auth" />
      <Card className="animate-fade-up w-full max-w-xl">
        <CardHeader>
          <CardTitle>Create your workspace</CardTitle>
          <CardDescription>
            The first account becomes the tenant administrator with full access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="tenantName">Workspace name</Label>
              <Input id="tenantName" placeholder="Acme Manufacturing" {...register('tenantName')} />
              {errors.tenantName && <p className="text-xs text-destructive">{errors.tenantName.message}</p>}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="tenantSlug">
                Workspace slug <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input id="tenantSlug" placeholder="acme" {...register('tenantSlug')} />
              {errors.tenantSlug && <p className="text-xs text-destructive">{errors.tenantSlug.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="firstName">First name</Label>
              <Input id="firstName" {...register('firstName')} />
              {errors.firstName && <p className="text-xs text-destructive">{errors.firstName.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last name</Label>
              <Input id="lastName" {...register('lastName')} />
              {errors.lastName && <p className="text-xs text-destructive">{errors.lastName.message}</p>}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email">Admin email</Label>
              <Input id="email" type="email" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" {...register('password')} />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            <Button type="submit" className="sm:col-span-2" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              {isSubmitting ? 'Creating workspace…' : 'Create workspace'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
