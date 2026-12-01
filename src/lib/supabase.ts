import { createClient } from '@supabase/supabase-js';

import type { Database } from '@/types';

function readEnv(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value;
}

export const supabase = createClient<Database>(
  readEnv('VITE_SUPABASE_URL'),
  readEnv('VITE_SUPABASE_ANON_KEY'),
  {
    auth: {
      // PKCE puts the magic-link token in a ?code= query param instead of a
      // #access_token= hash fragment, which would otherwise collide with
      // useHashView's use of the URL hash for routing.
      flowType: 'pkce',
      // Both already default to true; explicit so a session really does
      // survive reloads and silently refreshes until an actual sign-out.
      persistSession: true,
      autoRefreshToken: true,
    },
  },
);
