import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { checkIsOwner, requestOtp, signOut, subscribeToAuth } from '@/lib/api';

import { AuthContext } from './context';

interface OwnerCheck {
  userId: string;
  isOwner: boolean;
}

interface AuthProviderProps {
  children: React.ReactNode;
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [isSessionChecking, setIsSessionChecking] = useState(true);
  const [ownerCheck, setOwnerCheck] = useState<OwnerCheck | null>(null);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    return subscribeToAuth((next) => {
      setSession(next);
      setIsSessionChecking(false);
    });
  }, []);

  // Ask the database, not the client, whether this user may edit.
  useEffect(() => {
    if (!userId) {
      return;
    }
    let isCurrent = true;
    async function check(id: string) {
      try {
        const isOwner = await checkIsOwner();
        if (isCurrent) {
          setOwnerCheck({ userId: id, isOwner });
        }
      } catch {
        // Unknown means read-only; RLS would refuse writes anyway.
        if (isCurrent) {
          setOwnerCheck({ userId: id, isOwner: false });
        }
      }
    }
    void check(userId);
    return () => {
      isCurrent = false;
    };
  }, [userId]);

  // Derived during render (not a separate flag toggled by an effect), so
  // there's no window where isChecking is false before the owner check for
  // the *current* userId has actually landed — a route guard reading this
  // can never bounce a real owner away before the check confirms them.
  const isOwnerChecking = userId !== null && ownerCheck?.userId !== userId;
  const isChecking = isSessionChecking || isOwnerChecking;
  const isOwner =
    userId !== null && ownerCheck?.userId === userId && ownerCheck.isOwner;

  const handleRequestOtp = useCallback(async (email: string) => {
    await requestOtp(email);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
  }, []);

  const value = useMemo(
    () => ({
      session,
      isOwner,
      isChecking,
      requestOtp: handleRequestOtp,
      signOut: handleSignOut,
    }),
    [session, isOwner, isChecking, handleRequestOtp, handleSignOut],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
