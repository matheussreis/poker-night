import Section from '@/components/Section';
import { payouts, resultRows } from '@/lib/game';
import type { LiveGame } from '@/types';

import ResultsTable from './ResultsTable';
import SettleUp from './SettleUp';

interface ResultsSectionProps {
  game: LiveGame;
  actions?: React.ReactNode;
}

export default function ResultsSection({ game, actions }: ResultsSectionProps) {
  const rows = resultRows(game);
  const isFinal = payouts(game).ok;

  return (
    <Section
      id="results"
      title="Results"
      hint="Net = payout + chips sold − buy-ins − chips bought."
    >
      <ResultsTable rows={rows} isFinal={isFinal} />
      <SettleUp rows={rows} isFinal={isFinal} />
      {actions}
    </Section>
  );
}
