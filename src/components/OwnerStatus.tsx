import { toast } from 'sonner';

import OwnerLoginDialog from '@/components/OwnerLoginDialog';
import { useAuth } from '@/hooks/use-auth';
import { toUserMessage } from '@/lib/errors';

export default function OwnerStatus() {
  const { session, isOwner, isChecking, signOut } = useAuth();

  if (isChecking) {
    return null;
  }
  if (!session) {
    return <OwnerLoginDialog />;
  }

  async function handleSignOut() {
    try {
      await signOut();
    } catch (signOutError) {
      toast.error(toUserMessage(signOutError));
    }
  }

  return (
    <span className="flex items-center gap-2">
      {isOwner ? 'Editing as owner' : 'Signed in (view only)'}
      <button
        type="button"
        className="underline underline-offset-2 hover:text-foreground"
        onClick={() => void handleSignOut()}
      >
        Log out
      </button>
    </span>
  );
}
