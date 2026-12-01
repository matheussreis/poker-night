import { z } from 'zod';

// numeric columns arrive as numbers from PostgREST but may be strings in
// Realtime payloads, so coerce.
const money = z.coerce.number();
const nullableMoney = z.coerce.number().nullable();
const timestamp = z.string().min(1);

export const gameRowSchema = z.object({
  id: z.uuid(),
  status: z.enum(['live', 'ended']),
  buy_in: money,
  payout_mode: z.enum(['wta', 'split']),
  split_pct: z.number().int(),
  first_player_id: z.uuid().nullable(),
  second_player_id: z.uuid().nullable(),
  started_at: timestamp,
  ended_at: timestamp.nullable(),
  pot: nullableMoney,
});

export const playerRowSchema = z.object({
  id: z.uuid(),
  game_id: z.uuid(),
  name: z.string(),
  created_at: timestamp,
});

export const eventRowSchema = z.object({
  id: z.uuid(),
  game_id: z.uuid(),
  kind: z.enum(['buyin', 'rebuy', 'sale']),
  player_id: z.uuid(),
  to_player_id: z.uuid().nullable(),
  units: z.number().int(),
  created_at: timestamp,
});

export const defaultBuyInRowSchema = z.object({
  id: z.boolean(),
  buy_in: money,
});

const chipColor = z.enum(['black', 'green', 'red', 'white', 'blue']);

export const chipDenominationDefaultRowSchema = z.object({
  id: z.uuid(),
  color: chipColor,
  quantity: z.number().int(),
  value: money,
});

export const gameChipDenominationRowSchema = z.object({
  id: z.uuid(),
  game_id: z.uuid(),
  color: chipColor,
  quantity: z.number().int(),
  value: money,
});

export const liveGameRowSchema = gameRowSchema.extend({
  players: z.array(playerRowSchema),
  events: z.array(eventRowSchema),
  chip_denominations: z.array(gameChipDenominationRowSchema),
});

export const gameResultRowSchema = z.object({
  game_id: z.uuid(),
  player_name: z.string(),
  place: z.union([z.literal(1), z.literal(2)]).nullable(),
  buy_ins: z.number().int(),
  chips_sold: z.number().int(),
  chips_bought: z.number().int(),
  into_pot: money,
  sold_value: money,
  bought_value: money,
  payout: money,
  net: money,
});

export const nightRowSchema = gameRowSchema.extend({
  game_results: z.array(gameResultRowSchema),
  chip_denominations: z.array(gameChipDenominationRowSchema),
});

export const leaderboardRowSchema = z.object({
  key: z.string(),
  name: z.string(),
  games: z.coerce.number(),
  wins: z.coerce.number(),
  seconds: z.coerce.number(),
  paid_in: money,
  net: money,
});

/** Realtime DELETE payloads only carry the primary key. */
export const deletedRowSchema = z.object({ id: z.uuid() });

export type GameRow = z.infer<typeof gameRowSchema>;
export type PlayerRow = z.infer<typeof playerRowSchema>;
export type EventRow = z.infer<typeof eventRowSchema>;
export type LiveGameRow = z.infer<typeof liveGameRowSchema>;
export type GameResultRow = z.infer<typeof gameResultRowSchema>;
export type NightRow = z.infer<typeof nightRowSchema>;
export type LeaderboardRow = z.infer<typeof leaderboardRowSchema>;
export type DefaultBuyInRow = z.infer<typeof defaultBuyInRowSchema>;
export type ChipDenominationDefaultRow = z.infer<
  typeof chipDenominationDefaultRowSchema
>;
export type GameChipDenominationRow = z.infer<
  typeof gameChipDenominationRowSchema
>;
