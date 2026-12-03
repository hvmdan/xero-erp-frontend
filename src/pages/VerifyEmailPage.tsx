import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '@/lib/api/auth';
import { toMessage } from '@/lib/api/client';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);

  const submit = async () => {
    if (!token.trim()) {
      toast.error('Enter the verification token from your email.');
      return;
    }
    setBusy(true);
    try {
      await authApi.verifyEmail(token.trim());
      setVerified(true);
      toast.success('Email verified. All modules are now available.');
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
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MailCheck className="h-5 w-5" />
          </div>
          <CardTitle>{verified ? 'Email verified' : 'Verify your email'}</CardTitle>
          <CardDescription>
            {verified
              ? 'Your account is fully active.'
              : 'Paste the token from your verification email. Unverified accounts can only access their profile and sign-out actions.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {verified ? (
            <Button variant="aurora" className="w-full" onClick={() => navigate('/dashboard')}>
              Go to dashboard
            </Button>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="token">Verification token</Label>
                <Input id="token" value={token} onChange={(event) => setToken(event.target.value)} placeholder="Paste token" />
              </div>
              <Button variant="aurora" className="w-full" onClick={() => void submit()} disabled={busy}>
                {busy ? 'Verifying…' : 'Verify email'}
              </Button>
              <button
                type="button"
                className="w-full text-center text-xs text-muted-foreground hover:text-foreground hover:underline"
                onClick={async () => {
                  try {
                    await authApi.resendVerification();
                    toast.success('Verification email sent.');
                  } catch (error) {
                    toast.error(toMessage(error));
                  }
                }}
              >
                Resend verification email
              </button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
