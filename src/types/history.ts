import type { ChipDenomination, PayoutMode, Place } from './game';

export interface NightResult {
  playerName: string;
  place: Place | null;
  buyIns: number;
  chipsSold: number;
  chipsBought: number;
  intoPot: number;
  soldValue: number;
  boughtValue: number;
  payout: number;
  net: number;
}

export interface Night {
  id: string;
  startedAt: number;
  endedAt: number;
  buyIn: number;
  pot: number;
  payoutMode: PayoutMode;
  splitPct: number;
  results: NightResult[];
  chipDenominations: ChipDenomination[];
}

export interface LeaderboardEntry {
  key: string;
  name: string;
  games: number;
  wins: number;
  seconds: number;
  paidIn: number;
  net: number;
}

export interface History {
  nights: Night[];
  leaderboard: LeaderboardEntry[];
}
