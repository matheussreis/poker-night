import { Card, CardContent } from '@/components/ui/Card';
import { useLiveGame } from '@/hooks/use-live-game';
import { formatPoints } from '@/lib/formatters';
import { chipTotal } from '@/lib/game';
import type { LiveGame } from '@/types';

import ChipDenominationRow from './ChipDenominationRow';

interface ChipDenominationsFieldProps {
  game: LiveGame;
}

export default function ChipDenominationsField({
  game,
}: ChipDenominationsFieldProps) {
  const { setChipDenomination } = useLiveGame();

  return (
    <Card className="py-4">
      <CardContent className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">This game&apos;s chips</h2>
        <div className="flex flex-col gap-2">
          {game.chipDenominations.map((chip) => (
            <ChipDenominationRow
              key={chip.id}
              chip={chip}
              onCommit={(changes) =>
                setChipDenomination({ ...chip, ...changes })
              }
            />
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Total in play: {formatPoints(chipTotal(game.chipDenominations))}.
          Only affects this game — edit the defaults in Settings to change
          future games.
        </p>
      </CardContent>
    </Card>
  );
}
