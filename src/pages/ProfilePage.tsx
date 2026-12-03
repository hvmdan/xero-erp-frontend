import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { MailCheck, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '@/lib/api/auth';
import { toMessage } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/dashboard/Panel';
import { FormField } from '@/components/common/FormField';
import { formatDate } from '@/lib/utils';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'At least 8 characters.')
      .regex(/[a-z]/, 'Include a lowercase letter.')
      .regex(/[A-Z]/, 'Include an uppercase letter.')
      .regex(/\d/, 'Include a number.'),
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type PasswordForm = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => authApi.profile() });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  const submit = async (values: PasswordForm) => {
    try {
      await authApi.changePassword(values.currentPassword, values.newPassword);
      toast.success('Password updated. Sign in again with your new password.');
      reset();
    } catch (error) {
      toast.error(toMessage(error));
    }
  };

  if (profile.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    );
  }

  if (profile.isError || !profile.data?.data) {
    return (
      <ErrorState
        message={profile.error ? toMessage(profile.error) : 'Profile not found.'}
        onRetry={() => void profile.refetch()}
      />
    );
  }

  const user = profile.data.data;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">User profile</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your personal information and workspace access.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Personal information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <Detail label="First name" value={user.firstName} />
              <Detail label="Last name" value={user.lastName} />
              <Detail label="Email" value={user.email} />
              <Detail label="Phone" value={user.phone || '—'} />
              <Detail label="Status" value={user.status.toLowerCase()} />
              <Detail label="Last login" value={user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Never'} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Account & access</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Email verification</p>
              <div className="mt-1 flex items-center gap-2">
                {user.emailVerifiedAt ? (
                  <Badge variant="success">
                    <MailCheck className="mr-1 h-3 w-3" /> Verified
                  </Badge>
                ) : (
                  <Badge variant="warning">Not verified</Badge>
                )}
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Roles</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {user.roles.map((role) => (
                  <Badge key={role} variant="secondary">
                    {role}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                Permissions ({user.permissions.length})
              </p>
              <div className="scrollbar-thin mt-2 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                {user.permissions.map((permission) => (
                  <Badge key={permission} variant="outline" className="text-[10px]">
                    {permission}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <ShieldCheck className="h-4 w-4 text-primary" /> Change password
          </CardTitle>
          <CardDescription>Choose a strong password. All other sessions will be signed out.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(submit)} className="grid max-w-xl gap-4 sm:grid-cols-2">
            <FormField
              label="Current password"
              htmlFor="currentPassword"
              error={errors.currentPassword?.message}
              className="sm:col-span-2"
            >
              <Input id="currentPassword" type="password" autoComplete="current-password" {...register('currentPassword')} />
            </FormField>
            <FormField label="New password" htmlFor="newPassword" error={errors.newPassword?.message}>
              <Input id="newPassword" type="password" autoComplete="new-password" {...register('newPassword')} />
            </FormField>
            <FormField
              label="Confirm new password"
              htmlFor="confirmPassword"
              error={errors.confirmPassword?.message}
            >
              <Input id="confirmPassword" type="password" autoComplete="new-password" {...register('confirmPassword')} />
            </FormField>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating…' : 'Update password'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate text-sm">{value}</p>
    </div>
  );
}
