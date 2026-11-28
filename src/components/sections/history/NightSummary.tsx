import { formatEuro } from '@/lib/money';
import type { Night } from '@/types';

/** `Diogo 60% · Ana 40%` or `Eva took it all`. */
export function describePayout(night: Night): string {
  const first = night.results.find((result) => result.place === 1);
  const second = night.results.find((result) => result.place === 2);
  if (night.payoutMode === 'split' && first && second) {
    return `${first.playerName} ${night.splitPct}% · ${second.playerName} ${100 - night.splitPct}%`;
  }
  return `${first?.playerName ?? '?'} took it all`;
}

export function describeNight(night: Night): string {
  return `${night.results.length} players · buy-in ${formatEuro(night.buyIn)} · ${describePayout(night)}`;
}
