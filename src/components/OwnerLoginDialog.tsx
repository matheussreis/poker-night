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

export default function OwnerLoginDialog() {
  const { requestOtp } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setIsPending(true);
    setError(null);
    try {
      await requestOtp(String(form.get('email') ?? ''));
      setIsSent(true);
    } catch (requestError) {
      setError(toUserMessage(requestError));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        setIsSent(false);
        setError(null);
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
        {isSent ? (
          <p className="text-sm text-muted-foreground">
            If that email can sign in, a login link was sent. Open it on this
            device to finish logging in.
          </p>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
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
                {isPending ? 'Sending link…' : 'Send login link'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
