import { CHIP_COLORS, MAX_UNITS, MIN_UNITS } from '@/constants';
import type {
  ChipDenomination,
  EndGameValidation,
  GameChange,
  GameEvent,
  LiveGame,
  PayoutResult,
  Player,
  PlayerStats,
  ResultRow,
} from '@/types';

import { round2 } from './money';

function byCreatedAt(a: GameEvent, b: GameEvent): number {
  return a.createdAt - b.createdAt;
}

function byPaletteOrder(a: ChipDenomination, b: ChipDenomination): number {
  return CHIP_COLORS.indexOf(a.color) - CHIP_COLORS.indexOf(b.color);
}

function upsertById<T extends { id: string }>(items: T[], item: T): T[] {
  const index = items.findIndex((existing) => existing.id === item.id);
  if (index === -1) {
    return [...items, item];
  }
  return items.map((existing) => (existing.id === item.id ? item : existing));
}

function removePlayer(game: LiveGame, id: string): LiveGame {
  const { payout } = game;
  return {
    ...game,
    players: game.players.filter((player) => player.id !== id),
    events: game.events.filter(
      (event) =>
        event.playerId !== id && !(event.kind === 'sale' && event.toId === id),
    ),
    payout: {
      ...payout,
      firstId: payout.firstId === id ? null : payout.firstId,
      secondId: payout.secondId === id ? null : payout.secondId,
    },
  };
}

/**
 * The one reducer for the live game: used for optimistic local actions and
 * for incoming Realtime rows. Upserts dedupe by id, so the echo of our own
 * insert is a no-op; deletes of unknown ids are no-ops too.
 */
export function applyChange(game: LiveGame, change: GameChange): LiveGame {
  switch (change.type) {
    case 'upsert-player':
      return { ...game, players: upsertById(game.players, change.player) };
    case 'delete-player':
      return removePlayer(game, change.id);
    case 'upsert-event':
      return {
        ...game,
        events: upsertById(game.events, change.event).sort(byCreatedAt),
      };
    case 'delete-event':
      return {
        ...game,
        events: game.events.filter((event) => event.id !== change.id),
      };
    case 'update-settings':
      return {
        ...game,
        buyIn: change.settings.buyIn ?? game.buyIn,
        payout: change.settings.payout ?? game.payout,
      };
    case 'upsert-chip-denomination':
      return {
        ...game,
        chipDenominations: upsertById(
          game.chipDenominations,
          change.denomination,
        ).sort(byPaletteOrder),
      };
    case 'reset':
      return {
        ...game,
        players: [],
        events: [],
        payout: { ...game.payout, firstId: null, secondId: null },
      };
  }
}

export function playerStats(game: LiveGame, playerId: string): PlayerStats {
  const stats: PlayerStats = { buys: 0, sold: 0, bought: 0 };
  for (const event of game.events) {
    if (event.kind !== 'sale') {
      if (event.playerId === playerId) {
        stats.buys += event.units;
      }
      continue;
    }
    if (event.playerId === playerId) {
      stats.sold += event.units;
    }
    if (event.toId === playerId) {
      stats.bought += event.units;
    }
  }
  return stats;
}

export function totalBuyIns(game: LiveGame): number {
  return game.events.reduce(
    (total, event) => (event.kind === 'sale' ? total : total + event.units),
    0,
  );
}

export function pot(game: LiveGame): number {
  return round2(totalBuyIns(game) * game.buyIn);
}

export function chipTotal(chipDenominations: ChipDenomination[]): number {
  return round2(
    chipDenominations.reduce(
      (total, chip) => total + chip.quantity * chip.value,
      0,
    ),
  );
}

/** A color left at 0×0 isn't actually in the physical set. */
export function hasActiveChips(chipDenominations: ChipDenomination[]): boolean {
  return chipDenominations.some((chip) => chip.quantity > 0 || chip.value > 0);
}

function hasPlayer(game: LiveGame, id: string | null): id is string {
  return id !== null && game.players.some((player) => player.id === id);
}

export function payouts(game: LiveGame): PayoutResult {
  const { payout } = game;
  const total = pot(game);
  if (!hasPlayer(game, payout.firstId)) {
    return { ok: false, reason: 'no-winner' };
  }
  if (payout.mode === 'wta') {
    return { ok: true, amounts: { [payout.firstId]: total } };
  }
  if (!hasPlayer(game, payout.secondId) || payout.secondId === payout.firstId) {
    return { ok: false, reason: 'no-second' };
  }
  const first = round2((total * payout.pct) / 100);
  return {
    ok: true,
    amounts: {
      [payout.firstId]: first,
      [payout.secondId]: round2(total - first),
    },
  };
}

function placeOf(game: LiveGame, playerId: string): ResultRow['place'] {
  if (game.payout.firstId === playerId) {
    return 1;
  }
  if (game.payout.mode === 'split' && game.payout.secondId === playerId) {
    return 2;
  }
  return null;
}

export function resultRows(game: LiveGame): ResultRow[] {
  const result = payouts(game);
  const amounts = result.ok ? result.amounts : {};
  return game.players.map((player) => {
    const stats = playerStats(game, player.id);
    const intoPot = round2(stats.buys * game.buyIn);
    const soldValue = round2(stats.sold * game.buyIn);
    const boughtValue = round2(stats.bought * game.buyIn);
    const payout = amounts[player.id] ?? 0;
    return {
      player,
      place: placeOf(game, player.id),
      buyIns: stats.buys,
      chipsSold: stats.sold,
      chipsBought: stats.bought,
      intoPot,
      soldValue,
      boughtValue,
      payout,
      net: round2(payout + soldValue - intoPot - boughtValue),
    };
  });
}

/** A player can be removed only while their only event is the initial buy-in. */
export function canRemovePlayer(game: LiveGame, playerId: string): boolean {
  return !game.events.some(
    (event) =>
      (event.playerId === playerId && event.kind !== 'buyin') ||
      (event.kind === 'sale' && event.toId === playerId),
  );
}

/** The initial buy-in is the record of the player joining; it can't be undone. */
export function canUndoEvent(event: GameEvent): boolean {
  return event.kind !== 'buyin';
}

export function validateForEnd(game: LiveGame): EndGameValidation {
  if (game.players.length < 2) {
    return { ok: false, reason: 'too-few-players' };
  }
  const result = payouts(game);
  if (!result.ok) {
    return result;
  }
  return { ok: true };
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

export function isNameTaken(players: Player[], name: string): boolean {
  const key = normalizeName(name);
  return players.some((player) => normalizeName(player.name) === key);
}

export function clampUnits(units: number): number {
  return Math.max(MIN_UNITS, Math.min(MAX_UNITS, Math.round(units)));
}

export function findPlayerName(game: LiveGame, playerId: string): string {
  return game.players.find((player) => player.id === playerId)?.name ?? '?';
}
