import type { PayoutProblem } from '@/types';

export function payoutProblemText(
  problem: PayoutProblem,
  isOwner: boolean,
): string {
  if (!isOwner) {
    return 'The payout hasn’t been chosen yet.';
  }
  if (problem === 'no-winner') {
    return 'Pick a winner to see the final numbers.';
  }
  return 'Pick a different player for second place.';
}
