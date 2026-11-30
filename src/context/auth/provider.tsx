import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  checkIsOwner,
  requestOtp,
  signOut,
  subscribeToAuth,
  verifyOtp,
} from '@/lib/api';

import { AuthContext } from './context';

interface AuthProviderProps {
  children: React.ReactNode;
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [ownerUserId, setOwnerUserId] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    return subscribeToAuth((next) => {
      setSession(next);
      setIsChecking(false);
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
          setOwnerUserId(isOwner ? id : null);
        }
      } catch {
        // Unknown means read-only; RLS would refuse writes anyway.
        if (isCurrent) {
          setOwnerUserId(null);
        }
      }
    }
    void check(userId);
    return () => {
      isCurrent = false;
    };
  }, [userId]);

  const handleRequestOtp = useCallback(async (email: string) => {
    await requestOtp(email);
  }, []);

  const handleVerifyOtp = useCallback(async (email: string, token: string) => {
    await verifyOtp(email, token);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
    setOwnerUserId(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      isOwner: userId !== null && ownerUserId === userId,
      isChecking,
      requestOtp: handleRequestOtp,
      verifyOtp: handleVerifyOtp,
      signOut: handleSignOut,
    }),
    [
      session,
      userId,
      ownerUserId,
      isChecking,
      handleRequestOtp,
      handleVerifyOtp,
      handleSignOut,
    ],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
