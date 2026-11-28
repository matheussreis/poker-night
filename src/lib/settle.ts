import type { Transfer } from '@/types';

import { MONEY_EPSILON, round2 } from './money';

export interface Balance {
  name: string;
  net: number;
}

interface Remaining {
  name: string;
  amount: number;
}

function byAmountDesc(a: Remaining, b: Remaining): number {
  return b.amount - a.amount;
}

/** Greedy settle-up: the largest debtor pays the largest creditor, repeat. */
export function settleUp(balances: Balance[]): Transfer[] {
  const debtors = balances
    .filter((balance) => balance.net < -MONEY_EPSILON)
    .map((balance) => ({ name: balance.name, amount: -balance.net }))
    .sort(byAmountDesc);
  const creditors = balances
    .filter((balance) => balance.net > MONEY_EPSILON)
    .map((balance) => ({ name: balance.name, amount: balance.net }))
    .sort(byAmountDesc);

  const transfers: Transfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;
  let debtor = debtors[debtorIndex];
  let creditor = creditors[creditorIndex];
  while (debtor && creditor) {
    const amount = round2(Math.min(debtor.amount, creditor.amount));
    if (amount > MONEY_EPSILON) {
      transfers.push({ from: debtor.name, to: creditor.name, amount });
    }
    debtor.amount = round2(debtor.amount - amount);
    creditor.amount = round2(creditor.amount - amount);
    if (debtor.amount <= MONEY_EPSILON) {
      debtorIndex += 1;
      debtor = debtors[debtorIndex];
    }
    if (creditor.amount <= MONEY_EPSILON) {
      creditorIndex += 1;
      creditor = creditors[creditorIndex];
    }
  }
  return transfers;
}
