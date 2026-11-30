import ConfirmButton from '@/components/ConfirmButton';
import { useLiveGame } from '@/hooks/use-live-game';
import { validateForEnd } from '@/lib/game';
import { GameError, toUserMessage } from '@/lib/errors';
import type { LiveGame } from '@/types';

interface GameActionsProps {
  game: LiveGame;
}

export default function GameActions({ game }: GameActionsProps) {
  const { endGame, reset, cancelGame, isEnding } = useLiveGame();
  const validation = validateForEnd(game);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <ConfirmButton
          variant="default"
          confirmLabel="Tap again to save and end"
          disabled={!validation.ok || isEnding}
          onConfirm={() => void endGame()}
        >
          {isEnding ? 'Saving…' : 'End game & save to history'}
        </ConfirmButton>
        <ConfirmButton
          className="border-chip text-chip"
          confirmLabel="Tap again to clear this game"
          disabled={isEnding || game.players.length === 0}
          onConfirm={reset}
        >
          Reset game
        </ConfirmButton>
        <ConfirmButton
          className="border-chip text-chip"
          confirmLabel="Tap again to delete this game"
          disabled={isEnding}
          onConfirm={cancelGame}
        >
          Cancel game
        </ConfirmButton>
      </div>
      {!validation.ok && (
        <p className="text-sm text-muted-foreground">
          {toUserMessage(new GameError(validation.reason))}
        </p>
      )}
    </div>
  );
}
