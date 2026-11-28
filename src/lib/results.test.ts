import { describe, expect, it } from 'vitest';

import { exampleNight } from './__fixtures__/example-night';
import { round2 } from './money';
import { buildResults } from './results';

describe('buildResults', () => {
  it('builds one end_game row per player', () => {
    const rows = buildResults(exampleNight());
    expect(rows.find((row) => row.player_name === 'Diogo')).toEqual({
      player_name: 'Diogo',
      place: 1,
      buy_ins: 1,
      chips_sold: 0,
      chips_bought: 1,
      into_pot: 15,
      sold_value: 0,
      bought_value: 15,
      payout: 63,
      net: 33,
    });
    expect(round2(rows.reduce((sum, row) => sum + row.net, 0))).toBe(0);
    expect(round2(rows.reduce((sum, row) => sum + row.payout, 0))).toBe(105);
  });
});
