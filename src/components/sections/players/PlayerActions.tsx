import { useState } from 'react';

import ConfirmButton from '@/components/ConfirmButton';
import { Button } from '@/components/ui/Button';
import { useLiveGame } from '@/hooks/use-live-game';
import { canRemovePlayer } from '@/lib/game';
import { formatEuro } from '@/lib/money';
import type { LiveGame, Player } from '@/types';

import SellChipsForm from './SellChipsForm';

interface PlayerActionsProps {
  game: LiveGame;
  player: Player;
}

export default function PlayerActions({ game, player }: PlayerActionsProps) {
  const { rebuy, removePlayer } = useLiveGame();
  const [isSelling, setIsSelling] = useState(false);
  const buyers = game.players.filter((other) => other.id !== player.id);
  const isRemovable = canRemovePlayer(game, player.id);

  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <Button variant="outline" onClick={() => rebuy(player.id)}>
          Rebuy +{formatEuro(game.buyIn)}
        </Button>
        <Button
          variant="outline"
          className="text-chip"
          disabled={buyers.length === 0}
          aria-expanded={isSelling}
          onClick={() => setIsSelling((value) => !value)}
        >
          Sell chips…
        </Button>
        <ConfirmButton
          className="border-chip text-chip"
          confirmLabel="Confirm remove"
          disabled={!isRemovable}
          title={
            isRemovable
              ? 'Remove this player'
              : 'Undo their rebuys and sales first'
          }
          onConfirm={() => removePlayer(player.id)}
        >
          Remove
        </ConfirmButton>
      </div>
      {isSelling && (
        <SellChipsForm
          seller={player}
          buyers={buyers}
          buyIn={game.buyIn}
          onDone={() => setIsSelling(false)}
        />
      )}
    </>
  );
}
