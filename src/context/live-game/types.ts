import type { LiveGame } from '@/types';

export type LiveGameStatus = 'loading' | 'ready' | 'error';

export interface LiveGameContextType {
  game: LiveGame | null;
  status: LiveGameStatus;
  error: string | null;
  reload: () => void;
}
