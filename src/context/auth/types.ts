import type { Session } from '@supabase/supabase-js';

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface AuthContextType {
  session: Session | null;
  /** True only when the signed-in user is in `owners`. */
  isOwner: boolean;
  isChecking: boolean;
  signIn: (credentials: SignInCredentials) => Promise<void>;
  signOut: () => Promise<void>;
}
