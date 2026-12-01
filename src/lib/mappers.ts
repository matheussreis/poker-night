import { CHIP_COLORS } from '@/constants';
import type {
  ChipDenomination,
  GameEvent,
  GameSettings,
  LeaderboardEntry,
  LiveGame,
  Night,
  Player,
} from '@/types';

import type {
  EventRow,
  GameChipDenominationRow,
  GameRow,
  LeaderboardRow,
  LiveGameRow,
  NightRow,
  PlayerRow,
} from './schemas';

function toTime(value: string): number {
  return new Date(value).getTime();
}

export function toPlayer(row: PlayerRow): Player {
  return { id: row.id, name: row.name };
}

export function toGameEvent(row: EventRow): GameEvent {
  const base = {
    id: row.id,
    createdAt: toTime(row.created_at),
    playerId: row.player_id,
    units: row.units,
  };
  if (row.kind === 'sale') {
    if (!row.to_player_id) {
      throw new Error(`Sale ${row.id} has no buyer`);
    }
    return { ...base, kind: 'sale', toId: row.to_player_id };
  }
  return { ...base, kind: row.kind };
}

export function toGameSettings(row: GameRow): GameSettings {
  return {
    buyIn: row.buy_in,
    payout: {
      mode: row.payout_mode,
      firstId: row.first_player_id,
      secondId: row.second_player_id,
      pct: row.split_pct,
    },
  };
}

function byCreatedAt(a: { created_at: string }, b: { created_at: string }) {
  return toTime(a.created_at) - toTime(b.created_at);
}

export function toChipDenomination(
  row: Pick<GameChipDenominationRow, 'id' | 'color' | 'quantity' | 'value'>,
): ChipDenomination {
  return {
    id: row.id,
    color: row.color,
    quantity: row.quantity,
    value: row.value,
  };
}

function byPaletteOrder(
  a: GameChipDenominationRow,
  b: GameChipDenominationRow,
) {
  return CHIP_COLORS.indexOf(a.color) - CHIP_COLORS.indexOf(b.color);
}

export function toLiveGame(row: LiveGameRow): LiveGame {
  return {
    id: row.id,
    startedAt: toTime(row.started_at),
    ...toGameSettings(row),
    players: [...row.players].sort(byCreatedAt).map(toPlayer),
    events: [...row.events].sort(byCreatedAt).map(toGameEvent),
    chipDenominations: [...row.chip_denominations]
      .sort(byPaletteOrder)
      .map(toChipDenomination),
  };
}

export function toNight(row: NightRow): Night {
  return {
    id: row.id,
    startedAt: toTime(row.started_at),
    endedAt: toTime(row.ended_at ?? row.started_at),
    buyIn: row.buy_in,
    pot: row.pot ?? 0,
    payoutMode: row.payout_mode,
    splitPct: row.split_pct,
    results: row.game_results
      .map((result) => ({
        playerName: result.player_name,
        place: result.place,
        buyIns: result.buy_ins,
        chipsSold: result.chips_sold,
        chipsBought: result.chips_bought,
        intoPot: result.into_pot,
        soldValue: result.sold_value,
        boughtValue: result.bought_value,
        payout: result.payout,
        net: result.net,
      }))
      .sort((a, b) => b.net - a.net),
    chipDenominations: [...row.chip_denominations]
      .sort(byPaletteOrder)
      .map(toChipDenomination),
  };
}

export function toLeaderboardEntry(row: LeaderboardRow): LeaderboardEntry {
  return {
    key: row.key,
    name: row.name,
    games: row.games,
    wins: row.wins,
    seconds: row.seconds,
    paidIn: row.paid_in,
    net: row.net,
  };
}
