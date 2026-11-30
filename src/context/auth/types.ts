import type { Session } from '@supabase/supabase-js';

export interface AuthContextType {
  session: Session | null;
  /** True only when the signed-in user is in `owners`. */
  isOwner: boolean;
  isChecking: boolean;
  requestOtp: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}
