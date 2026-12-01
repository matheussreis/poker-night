import ActivityLog from '@/components/sections/activity/ActivityLog';
import PayoutEditor from '@/components/sections/payout/PayoutEditor';
import PayoutPanel from '@/components/sections/payout/PayoutPanel';
import AddPlayerForm from '@/components/sections/players/AddPlayerForm';
import PlayerActions from '@/components/sections/players/PlayerActions';
import PlayersSection from '@/components/sections/players/PlayersSection';
import GameActions from '@/components/sections/results/GameActions';
import ResultsSection from '@/components/sections/results/ResultsSection';
import BuyInField from '@/components/sections/settings/BuyInField';
import ChipDenominationsField from '@/components/sections/settings/ChipDenominationsField';
import { useAuth } from '@/hooks/use-auth';
import { useLiveGame } from '@/hooks/use-live-game';

import ChipSetPanel from './ChipSetPanel';
import NoGameState from './NoGameState';
import NotSavedBanner from './NotSavedBanner';
import StartGameButton from './StartGameButton';

interface GameViewProps {
  isSettingsOpen: boolean;
}

export default function GameView({ isSettingsOpen }: GameViewProps) {
  const { isOwner } = useAuth();
  const { game, status, error, reload, undo } = useLiveGame();

  if (status === 'loading') {
    return <p className="text-muted-foreground">Loading the game…</p>;
  }
  if (status === 'error') {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-chip">Could not load the game. {error}</p>
        <button type="button" className="underline" onClick={reload}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      {isOwner && <NotSavedBanner />}
      {!game && <NoGameState action={isOwner && <StartGameButton />} />}
      {game && (
        <>
          {isOwner && isSettingsOpen && (
            <section id="settings" className="flex flex-col gap-4">
              <BuyInField buyIn={game.buyIn} />
              <ChipDenominationsField game={game} />
            </section>
          )}
          <ChipSetPanel game={game} />
          <PlayersSection
            game={game}
            form={isOwner && <AddPlayerForm />}
            renderActions={
              isOwner
                ? (player) => <PlayerActions game={game} player={player} />
                : undefined
            }
          />
          <ActivityLog game={game} onUndo={isOwner ? undo : undefined} />
          <PayoutPanel
            game={game}
            editor={isOwner && <PayoutEditor game={game} />}
          />
          <ResultsSection
            game={game}
            actions={isOwner && <GameActions game={game} />}
          />
        </>
      )}
    </div>
  );
}
