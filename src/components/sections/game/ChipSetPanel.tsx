import Section from '@/components/Section';
import { Card, CardContent } from '@/components/ui/Card';
import type { LiveGame } from '@/types';

import ChipSetSummary from './ChipSetSummary';

interface ChipSetPanelProps {
  game: LiveGame;
}

export default function ChipSetPanel({ game }: ChipSetPanelProps) {
  if (game.chipDenominations.length === 0) {
    // Briefly empty right after starting a game, until Realtime backfills it.
    return null;
  }

  return (
    <Section id="chips" title="Chips">
      <Card className="py-4">
        <CardContent className="px-4">
          <ChipSetSummary chipDenominations={game.chipDenominations} />
        </CardContent>
      </Card>
    </Section>
  );
}
