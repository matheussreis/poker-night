import { findPlayerName, payouts } from '@/lib/game';
import type { LiveGame } from '@/types';

import { payoutProblemText } from './copy';

interface PayoutSummaryProps {
  game: LiveGame;
}

/** Read-only payout line for viewers. */
export default function PayoutSummary({ game }: PayoutSummaryProps) {
  const { payout } = game;
  const result = payouts(game);
  if (!result.ok) {
    return (
      <p className="text-sm text-muted-foreground">
        {payoutProblemText(result.reason, false)}
      </p>
    );
  }
  if (payout.mode === 'wta' || !payout.secondId) {
    return (
      <p>
        <strong>Winner takes all</strong> ·{' '}
        {payout.firstId && findPlayerName(game, payout.firstId)}
      </p>
    );
  }
  return (
    <p>
      <strong>Split top two</strong> ·{' '}
      {payout.firstId && findPlayerName(game, payout.firstId)} {payout.pct}% ·{' '}
      {findPlayerName(game, payout.secondId)} {100 - payout.pct}%
    </p>
  );
}
