import { describe, expect, it } from 'vitest';

import type { LiveGame } from '@/types';

import {
  ANA,
  BRUNO,
  BRUNO_REBUY,
  CARLA,
  CARLA_SALE,
  DIOGO,
  EVA,
  exampleNight,
} from './__fixtures__/example-night';
import {
  applyChange,
  canRemovePlayer,
  isNameTaken,
  payouts,
  playerStats,
  pot,
  resultRows,
  totalBuyIns,
  validateForEnd,
} from './game';
import { round2 } from './money';

function netsByName(game: LiveGame): Record<string, number> {
  return Object.fromEntries(
    resultRows(game).map((row) => [row.player.name, row.net]),
  );
}

function sumOfNets(game: LiveGame): number {
  return round2(resultRows(game).reduce((sum, row) => sum + row.net, 0));
}

describe('example night', () => {
  const game = exampleNight();

  it('has a €105 pot', () => {
    expect(totalBuyIns(game)).toBe(7);
    expect(pot(game)).toBe(105);
  });

  it('pays Diogo 60% and Ana 40%', () => {
    expect(payouts(game)).toEqual({
      ok: true,
      amounts: { [DIOGO.id]: 63, [ANA.id]: 42 },
    });
  });

  it('gives the expected nets', () => {
    expect(netsByName(game)).toEqual({
      Ana: 27,
      Bruno: -30,
      Carla: 0,
      Diogo: 33,
      Eva: -30,
    });
  });

  it('nets sum to zero', () => {
    expect(sumOfNets(game)).toBe(0);
  });

  it('marks places', () => {
    const places = resultRows(game).map((row) => row.place);
    expect(places).toEqual([2, null, null, 1, null]);
  });
});

describe('sales', () => {
  it('change neither the pot nor other players', () => {
    const withSale = exampleNight();
    const withoutSale = applyChange(withSale, {
      type: 'delete-event',
      id: CARLA_SALE.id,
    });
    expect(pot(withSale)).toBe(pot(withoutSale));
    for (const player of [ANA, BRUNO, EVA]) {
      expect(playerStats(withSale, player.id)).toEqual(
        playerStats(withoutSale, player.id),
      );
    }
    expect(playerStats(withSale, CARLA.id).sold).toBe(1);
    expect(playerStats(withSale, DIOGO.id).bought).toBe(1);
    expect(sumOfNets(withSale)).toBe(0);
  });
});

describe('buy-in changes', () => {
  it('scale every amount from 15 to 25', () => {
    const at15 = exampleNight();
    const at25 = applyChange(at15, {
      type: 'update-settings',
      settings: { buyIn: 25 },
    });
    expect(pot(at25)).toBe(175);
    const rows15 = resultRows(at15);
    const rows25 = resultRows(at25);
    rows25.forEach((row, index) => {
      const before = rows15[index];
      expect(before).toBeDefined();
      if (!before) {
        return;
      }
      for (const key of [
        'intoPot',
        'soldValue',
        'boughtValue',
        'payout',
        'net',
      ] as const) {
        expect(row[key]).toBeCloseTo((before[key] * 25) / 15, 2);
      }
    });
    expect(sumOfNets(at25)).toBe(0);
  });
});

describe('payouts', () => {
  it('splits €105 70/30 as €73.50 / €31.50', () => {
    const game = applyChange(exampleNight(), {
      type: 'update-settings',
      settings: {
        payout: { mode: 'split', firstId: DIOGO.id, secondId: ANA.id, pct: 70 },
      },
    });
    expect(payouts(game)).toEqual({
      ok: true,
      amounts: { [DIOGO.id]: 73.5, [ANA.id]: 31.5 },
    });
    expect(sumOfNets(game)).toBe(0);
  });

  it('gives the winner everything in winner-takes-all', () => {
    const game = applyChange(exampleNight(), {
      type: 'update-settings',
      settings: {
        payout: { mode: 'wta', firstId: EVA.id, secondId: ANA.id, pct: 60 },
      },
    });
    expect(payouts(game)).toEqual({ ok: true, amounts: { [EVA.id]: 105 } });
    expect(resultRows(game).map((row) => row.place)).toEqual([
      null,
      null,
      null,
      null,
      1,
    ]);
  });

  it('rounds an odd split so the payouts still sum to the pot', () => {
    const game = applyChange(exampleNight(), {
      type: 'update-settings',
      settings: {
        buyIn: 12.35,
        payout: { mode: 'split', firstId: DIOGO.id, secondId: ANA.id, pct: 33 },
      },
    });
    const result = payouts(game);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const total = Object.values(result.amounts).reduce((a, b) => a + b, 0);
    expect(round2(total)).toBe(pot(game));
    expect(sumOfNets(game)).toBe(0);
  });
});

describe('applyChange', () => {
  it('is idempotent: the same event twice counts once', () => {
    const game = exampleNight();
    const once = applyChange(game, {
      type: 'upsert-event',
      event: {
        ...BRUNO_REBUY,
        id: 'rebuy-2',
        createdAt: BRUNO_REBUY.createdAt + 1,
      },
    });
    const twice = applyChange(once, {
      type: 'upsert-event',
      event: {
        ...BRUNO_REBUY,
        id: 'rebuy-2',
        createdAt: BRUNO_REBUY.createdAt + 1,
      },
    });
    expect(totalBuyIns(once)).toBe(8);
    expect(twice).toEqual(once);
  });

  it('is idempotent for players', () => {
    const game = exampleNight();
    const again = applyChange(game, { type: 'upsert-player', player: ANA });
    expect(again.players).toEqual(game.players);
  });

  it('restores the prior totals when an event is deleted', () => {
    const before = exampleNight();
    const added = applyChange(before, {
      type: 'upsert-event',
      event: { ...BRUNO_REBUY, id: 'rebuy-2', units: 3 },
    });
    const removed = applyChange(added, { type: 'delete-event', id: 'rebuy-2' });
    expect(pot(added)).toBe(150);
    expect(resultRows(removed)).toEqual(resultRows(before));
  });

  it('keeps events ordered by time', () => {
    const game = applyChange(exampleNight(), {
      type: 'upsert-event',
      event: { ...BRUNO_REBUY, id: 'early', createdAt: 0 },
    });
    expect(game.events[0]?.id).toBe('early');
  });

  it('ignores deletes of unknown ids', () => {
    const game = exampleNight();
    expect(applyChange(game, { type: 'delete-event', id: 'nope' })).toEqual(
      game,
    );
    expect(applyChange(game, { type: 'delete-player', id: 'nope' })).toEqual(
      game,
    );
  });

  it('deleting a player drops their events and payout picks', () => {
    const game = applyChange(exampleNight(), {
      type: 'delete-player',
      id: DIOGO.id,
    });
    expect(game.players.map((player) => player.name)).not.toContain('Diogo');
    expect(game.events.some((event) => event.id === CARLA_SALE.id)).toBe(false);
    expect(game.payout.firstId).toBeNull();
    expect(game.payout.secondId).toBe(ANA.id);
  });

  it('reset clears players, events and picks but keeps the buy-in', () => {
    const game = applyChange(exampleNight(), { type: 'reset' });
    expect(game.players).toEqual([]);
    expect(game.events).toEqual([]);
    expect(game.buyIn).toBe(15);
    expect(game.payout.firstId).toBeNull();
    expect(pot(game)).toBe(0);
  });
});

describe('canRemovePlayer', () => {
  const game = exampleNight();

  it('is true with only the initial buy-in', () => {
    expect(canRemovePlayer(game, ANA.id)).toBe(true);
  });

  it('is false after a rebuy', () => {
    expect(canRemovePlayer(game, BRUNO.id)).toBe(false);
  });

  it('is false for the seller and the buyer of a sale', () => {
    expect(canRemovePlayer(game, CARLA.id)).toBe(false);
    expect(canRemovePlayer(game, DIOGO.id)).toBe(false);
  });
});

describe('validateForEnd', () => {
  it('accepts the example night', () => {
    expect(validateForEnd(exampleNight())).toEqual({ ok: true });
  });

  it('blocks fewer than two players', () => {
    const game: LiveGame = {
      ...exampleNight(),
      players: [ANA],
      events: [],
      payout: { mode: 'wta', firstId: ANA.id, secondId: null, pct: 50 },
    };
    expect(validateForEnd(game)).toEqual({
      ok: false,
      reason: 'too-few-players',
    });
  });

  it('blocks a missing winner', () => {
    const base = exampleNight();
    const game = { ...base, payout: { ...base.payout, firstId: null } };
    expect(validateForEnd(game)).toEqual({ ok: false, reason: 'no-winner' });
  });

  it('blocks second place equal to first', () => {
    const base = exampleNight();
    const game = { ...base, payout: { ...base.payout, secondId: DIOGO.id } };
    expect(validateForEnd(game)).toEqual({ ok: false, reason: 'no-second' });
  });

  it('blocks a winner who is not at the table', () => {
    const base = exampleNight();
    const game = { ...base, payout: { ...base.payout, firstId: 'ghost' } };
    expect(validateForEnd(game)).toEqual({ ok: false, reason: 'no-winner' });
  });
});

describe('isNameTaken', () => {
  it('compares names case-insensitively and trimmed', () => {
    const { players } = exampleNight();
    expect(isNameTaken(players, '  ana ')).toBe(true);
    expect(isNameTaken(players, 'Anabela')).toBe(false);
  });
});
