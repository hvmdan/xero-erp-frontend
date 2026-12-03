import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, MailCheck, ShieldCheck, ShieldOff } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '@/lib/api/auth';
import { toMessage } from '@/lib/api/client';
import type { TwoFactorSetup } from '@/lib/api/types';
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

      <TwoFactorCard enabled={Boolean(user.twoFactorEnabled)} />
    </div>
  );
}

const codeSchema = z.object({ code: z.string().trim().min(6, 'Enter a 6-digit code.') });
type CodeForm = z.infer<typeof codeSchema>;

function TwoFactorCard({ enabled }: { enabled: boolean }) {
  const queryClient = useQueryClient();
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  const status = useQuery({ queryKey: ['2fa-status'], queryFn: () => authApi.twoFactorStatus() });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CodeForm>({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['2fa-status'] });
    void queryClient.invalidateQueries({ queryKey: ['profile'] });
  };

  const beginSetup = useMutation({
    mutationFn: () => authApi.setupTwoFactor(),
    onSuccess: (response) => setSetup(response.data),
    onError: (error) => toast.error(toMessage(error)),
  });

  const enable = useMutation({
    mutationFn: (code: string) => authApi.enableTwoFactor(code),
    onSuccess: (response) => {
      setRecoveryCodes(response.data.recoveryCodes);
      setSetup(null);
      reset();
      invalidate();
      toast.success('Two-factor authentication enabled.');
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const disable = useMutation({
    mutationFn: (code: string) => authApi.disableTwoFactor(code),
    onSuccess: () => {
      reset();
      setRecoveryCodes(null);
      invalidate();
      toast.success('Two-factor authentication disabled.');
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  const isEnabled = status.data?.data.enabled ?? enabled;
  const remaining = status.data?.data.recoveryCodesRemaining ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          {isEnabled ? (
            <ShieldCheck className="h-4 w-4 text-primary" />
          ) : (
            <ShieldOff className="h-4 w-4 text-muted-foreground" />
          )}
          Two-factor authentication
        </CardTitle>
        <CardDescription>
          Add a second step to sign-in using a TOTP authenticator app and one-time recovery codes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {status.isPending ? (
          <Skeleton className="h-24 w-full rounded-lg" />
        ) : isEnabled ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="success">
                <ShieldCheck className="mr-1 h-3 w-3" /> Enabled
              </Badge>
              <span className="text-xs text-muted-foreground">
                {remaining} recovery code{remaining === 1 ? '' : 's'} remaining
              </span>
            </div>

            {recoveryCodes ? (
              <div className="border-border/70 bg-muted/40 space-y-2 rounded-lg border p-4">
                <p className="text-xs font-medium">Save these recovery codes now — they are shown only once.</p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                  {recoveryCodes.map((code) => (
                    <code key={code} className="rounded bg-background px-2 py-1 text-center text-xs">
                      {code}
                    </code>
                  ))}
                </div>
              </div>
            ) : null}

            <form onSubmit={handleSubmit((values) => disable.mutate(values.code))} className="max-w-xs space-y-3">
              <FormField label="Confirm with a code" htmlFor="disableCode" error={errors.code?.message}>
                <Input id="disableCode" inputMode="numeric" placeholder="123456" {...register('code')} />
              </FormField>
              <Button type="submit" variant="destructive" disabled={disable.isPending}>
                <ShieldOff className="h-4 w-4" />
                {disable.isPending ? 'Disabling…' : 'Disable 2FA'}
              </Button>
            </form>
          </div>
        ) : setup ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Scan the QR code with your authenticator app, then enter the generated code to confirm.
            </p>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <img src={setup.qrDataUrl} alt="Two-factor setup QR code" className="h-40 w-40 rounded-lg border" />
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Or enter this key manually</p>
                <code className="block break-all rounded bg-muted px-2 py-1 text-xs">{setup.secret}</code>
              </div>
            </div>
            <form onSubmit={handleSubmit((values) => enable.mutate(values.code))} className="max-w-xs space-y-3">
              <FormField label="Verification code" htmlFor="enableCode" error={errors.code?.message}>
                <Input id="enableCode" inputMode="numeric" placeholder="123456" autoFocus {...register('code')} />
              </FormField>
              <div className="flex gap-2">
                <Button type="submit" disabled={enable.isPending}>
                  <ShieldCheck className="h-4 w-4" />
                  {enable.isPending ? 'Enabling…' : 'Confirm & enable'}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setSetup(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Two-factor authentication is currently disabled on your account.
            </p>
            <Button onClick={() => beginSetup.mutate()} disabled={beginSetup.isPending}>
              <KeyRound className="h-4 w-4" />
              {beginSetup.isPending ? 'Preparing…' : 'Set up 2FA'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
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
