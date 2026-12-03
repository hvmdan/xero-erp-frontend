import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '@/lib/api/auth';
import { toMessage } from '@/lib/api/client';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [tenantSlug, setTenantSlug] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await authApi.forgotPassword(email, tenantSlug || undefined);
      setSent(true);
      toast.success('If the account exists, a reset link has been sent.');
    } catch (error) {
      toast.error(toMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 py-12">
      <AuroraBackground variant="auth" />
      <Card className="animate-fade-up w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset password</CardTitle>
          <CardDescription>We will email a one-hour reset link to your account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sent ? (
            <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
              Check your inbox. For security, we do not disclose whether the account exists.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="email">Work email</Label>
                <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tenantSlug">
                  Tenant slug <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input id="tenantSlug" value={tenantSlug} onChange={(event) => setTenantSlug(event.target.value)} />
              </div>
              <Button variant="aurora" className="w-full" disabled={busy || !email} onClick={() => void submit()}>
                {busy ? 'Sending…' : 'Send reset link'}
              </Button>
            </>
          )}
          <Button variant="ghost" asChild className="w-full">
            <Link to="/login">
              <ArrowLeft className="h-4 w-4" /> Back to sign in
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
