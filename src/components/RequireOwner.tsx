import { Navigate } from 'react-router-dom';

import { useAuth } from '@/hooks/use-auth';

interface RequireOwnerProps {
  children: React.ReactNode;
}

/** Gates a route to the owner. Waits for the session restore before redirecting. */
export default function RequireOwner({ children }: RequireOwnerProps) {
  const { isOwner, isChecking } = useAuth();

  if (isChecking) {
    return <p className="text-muted-foreground">Checking access…</p>;
  }
  if (!isOwner) {
    return <Navigate to="/" replace />;
  }
  return children;
}
