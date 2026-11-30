import type { GameEvent, LiveGame, Player } from '@/types';

const START = Date.UTC(2026, 10, 27, 20, 0);
const MINUTE = 60_000;

export const ANA: Player = { id: 'ana', name: 'Ana' };
export const BRUNO: Player = { id: 'bruno', name: 'Bruno' };
export const CARLA: Player = { id: 'carla', name: 'Carla' };
export const DIOGO: Player = { id: 'diogo', name: 'Diogo' };
export const EVA: Player = { id: 'eva', name: 'Eva' };

const PLAYERS = [ANA, BRUNO, CARLA, DIOGO, EVA];

const BUY_INS: GameEvent[] = PLAYERS.map((player, index) => ({
  id: `buyin-${player.id}`,
  createdAt: START + index * 30_000,
  kind: 'buyin',
  playerId: player.id,
  units: 1,
}));

export const BRUNO_REBUY: GameEvent = {
  id: 'rebuy-bruno',
  createdAt: START + 40 * MINUTE,
  kind: 'rebuy',
  playerId: BRUNO.id,
  units: 1,
};

export const CARLA_SALE: GameEvent = {
  id: 'sale-carla-diogo',
  createdAt: START + 62 * MINUTE,
  kind: 'sale',
  playerId: CARLA.id,
  toId: DIOGO.id,
  units: 1,
};

export const EVA_REBUY: GameEvent = {
  id: 'rebuy-eva',
  createdAt: START + 80 * MINUTE,
  kind: 'rebuy',
  playerId: EVA.id,
  units: 1,
};

/** The example night from docs/index.html and the plan's acceptance checks. */
export function exampleNight(): LiveGame {
  return {
    id: 'game-1',
    buyIn: 15,
    startedAt: START,
    players: [...PLAYERS],
    events: [...BUY_INS, BRUNO_REBUY, CARLA_SALE, EVA_REBUY],
    payout: { mode: 'split', firstId: DIOGO.id, secondId: ANA.id, pct: 60 },
    chipDenominations: [],
  };
}
