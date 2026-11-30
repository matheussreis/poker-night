import type { ChipDenomination, LiveGame, PayoutConfig } from '@/types';

export type LiveGameStatus = 'loading' | 'ready' | 'error';

export interface SellOptions {
  sellerId: string;
  buyerId: string;
  units: number;
}

/** A write that failed and was rolled back. Retry re-sends it with the same ids. */
export interface FailedWrite {
  id: string;
  label: string;
}

export interface LiveGameContextType {
  game: LiveGame | null;
  status: LiveGameStatus;
  error: string | null;
  failedWrites: FailedWrite[];
  isEnding: boolean;
  reload: () => void;
  retryFailed: () => void;
  dismissFailed: () => void;
  startGame: () => void;
  /** Returns false (and toasts) when the name can't be used. */
  addPlayer: (name: string) => boolean;
  rebuy: (playerId: string) => void;
  sell: (options: SellOptions) => void;
  undo: (eventId: string) => void;
  removePlayer: (playerId: string) => void;
  setBuyIn: (buyIn: number) => void;
  setPayout: (payout: PayoutConfig) => void;
  setChipDenomination: (denomination: ChipDenomination) => void;
  reset: () => void;
  cancelGame: () => void;
  /** Resolves true once the night is saved to history. */
  endGame: () => Promise<boolean>;
}
