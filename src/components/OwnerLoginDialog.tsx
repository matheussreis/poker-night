import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useAuth } from '@/hooks/use-auth';
import { toUserMessage } from '@/lib/errors';

type Step = 'email' | 'code';

export default function OwnerLoginDialog() {
  const { requestOtp, verifyOtp } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setStep('email');
    setEmail('');
    setError(null);
  }

  async function handleRequestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextEmail = String(form.get('email') ?? '');
    setIsPending(true);
    setError(null);
    try {
      await requestOtp(nextEmail);
      setEmail(nextEmail);
      setStep('code');
    } catch (requestError) {
      setError(toUserMessage(requestError));
    } finally {
      setIsPending(false);
    }
  }

  async function handleVerifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setIsPending(true);
    setError(null);
    try {
      await verifyOtp(email, String(form.get('code') ?? ''));
      setIsOpen(false);
    } catch (verifyError) {
      setError(toUserMessage(verifyError));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        reset();
      }}
    >
      <DialogTrigger className="underline underline-offset-2 hover:text-foreground">
        Owner login
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Owner login</DialogTitle>
          <DialogDescription>
            Only the game’s owner can make changes. Everyone else can watch.
          </DialogDescription>
        </DialogHeader>
        {step === 'email' ? (
          <form className="flex flex-col gap-4" onSubmit={handleRequestCode}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="owner-email">Email</Label>
              <Input
                id="owner-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                aria-invalid={error ? true : undefined}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-chip">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Sending code…' : 'Send code'}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleVerifyCode}>
            <p className="text-sm text-muted-foreground">
              If that email can sign in, a code was sent to {email}.
            </p>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="owner-code">6-digit code</Label>
              <Input
                id="owner-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                minLength={6}
                maxLength={6}
                required
                aria-invalid={error ? true : undefined}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-chip">
                {error}
              </p>
            )}
            <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
              <button
                type="button"
                className="text-sm underline underline-offset-2"
                onClick={reset}
              >
                Use a different email
              </button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Checking…' : 'Log in'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
