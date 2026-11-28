import { Card, CardContent } from '@/components/ui/Card';
import Section from '@/components/Section';
import type { LiveGame } from '@/types';

import PayoutSummary from './PayoutSummary';

interface PayoutPanelProps {
  game: LiveGame;
  editor?: React.ReactNode;
}

export default function PayoutPanel({ game, editor }: PayoutPanelProps) {
  return (
    <Section id="payout" title="Payout">
      <Card className="py-4">
        <CardContent className="flex flex-col gap-3.5 px-4">
          {editor ?? <PayoutSummary game={game} />}
        </CardContent>
      </Card>
    </Section>
  );
}
