import { describe, expect, it } from 'vitest';

import { exampleNight } from './__fixtures__/example-night';
import { resultRows } from './game';
import { round2 } from './money';
import { settleUp } from './settle';

function sum(values: number[]): number {
  return round2(values.reduce((total, value) => total + value, 0));
}

describe('settleUp', () => {
  it('settles the example night', () => {
    const balances = resultRows(exampleNight()).map((row) => ({
      name: row.player.name,
      net: row.net,
    }));
    const transfers = settleUp(balances);
    expect(transfers).toEqual([
      { from: 'Bruno', to: 'Diogo', amount: 30 },
      { from: 'Eva', to: 'Diogo', amount: 3 },
      { from: 'Eva', to: 'Ana', amount: 27 },
    ]);
  });

  it('transfers sum to the total of negative nets', () => {
    const balances = [
      { name: 'A', net: -12.34 },
      { name: 'B', net: -40 },
      { name: 'C', net: 0 },
      { name: 'D', net: 25.17 },
      { name: 'E', net: 27.17 },
    ];
    const transfers = settleUp(balances);
    const debts = sum(
      balances
        .filter((balance) => balance.net < 0)
        .map((balance) => -balance.net),
    );
    expect(sum(transfers.map((transfer) => transfer.amount))).toBe(debts);
  });

  it('returns nothing when everyone is even', () => {
    expect(
      settleUp([
        { name: 'A', net: 0 },
        { name: 'B', net: 0 },
      ]),
    ).toEqual([]);
  });
});
