export interface Player {
  id: string;
  name: string;
}

export type BuyEventKind = 'buyin' | 'rebuy';
export type GameEventKind = BuyEventKind | 'sale';

export interface BuyEvent {
  id: string;
  createdAt: number;
  kind: BuyEventKind;
  playerId: string;
  units: number;
}

export interface SaleEvent {
  id: string;
  createdAt: number;
  kind: 'sale';
  playerId: string;
  toId: string;
  units: number;
}

export type GameEvent = BuyEvent | SaleEvent;

export type PayoutMode = 'wta' | 'split';

export interface PayoutConfig {
  mode: PayoutMode;
  firstId: string | null;
  secondId: string | null;
  pct: number;
}

export type ChipColor = 'black' | 'green' | 'red' | 'white' | 'blue';

export interface ChipDenomination {
  id: string;
  color: ChipColor;
  quantity: number;
  value: number;
}

export interface LiveGame {
  id: string;
  buyIn: number;
  startedAt: number;
  players: Player[];
  events: GameEvent[];
  payout: PayoutConfig;
  chipDenominations: ChipDenomination[];
}

export type GameSettings = Pick<LiveGame, 'buyIn' | 'payout'>;

/** A change to the live game, from a local action or a Realtime row. */
export type GameChange =
  | { type: 'upsert-player'; player: Player }
  | { type: 'delete-player'; id: string }
  | { type: 'upsert-event'; event: GameEvent }
  | { type: 'delete-event'; id: string }
  | { type: 'update-settings'; settings: Partial<GameSettings> }
  | { type: 'upsert-chip-denomination'; denomination: ChipDenomination }
  | { type: 'reset' };

export interface PlayerStats {
  buys: number;
  sold: number;
  bought: number;
}

export type Place = 1 | 2;

export interface ResultRow {
  player: Player;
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

export type PayoutProblem = 'no-winner' | 'no-second';

export type PayoutResult =
  | { ok: true; amounts: Record<string, number> }
  | { ok: false; reason: PayoutProblem };

export type EndGameProblem = 'too-few-players' | PayoutProblem;

export type EndGameValidation =
  { ok: true } | { ok: false; reason: EndGameProblem };

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

/** One row of the `p_results` payload for the `end_game` RPC. */
export interface GameResultInput {
  player_name: string;
  place: Place | null;
  buy_ins: number;
  chips_sold: number;
  chips_bought: number;
  into_pot: number;
  sold_value: number;
  bought_value: number;
  payout: number;
  net: number;
}
