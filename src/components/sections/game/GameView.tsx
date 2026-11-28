import { useLiveGame } from '@/hooks/use-live-game';

import ActivityLog from '@/components/sections/activity/ActivityLog';
import PayoutPanel from '@/components/sections/payout/PayoutPanel';
import PlayersSection from '@/components/sections/players/PlayersSection';
import ResultsSection from '@/components/sections/results/ResultsSection';
import NoGameState from './NoGameState';

export default function GameView() {
  const { game, status, error, reload } = useLiveGame();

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
  if (!game) {
    return <NoGameState />;
  }

  return (
    <div className="flex flex-col gap-7">
      <PlayersSection game={game} />
      <ActivityLog game={game} />
      <PayoutPanel game={game} />
      <ResultsSection game={game} />
    </div>
  );
}
