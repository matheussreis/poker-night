import Section from '@/components/Section';
import type { LiveGame, Player } from '@/types';

import PlayerRow from './PlayerRow';

interface PlayersSectionProps {
  game: LiveGame;
  form?: React.ReactNode;
  renderActions?: (player: Player) => React.ReactNode;
}

export default function PlayersSection({
  game,
  form,
  renderActions,
}: PlayersSectionProps) {
  return (
    <Section
      id="players"
      title="Players"
      hint={form ? 'Adding a player buys them in once.' : undefined}
    >
      {form}
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border bg-card">
        {game.players.length === 0 && (
          <li className="px-4 py-6 text-center text-muted-foreground">
            {form
              ? 'No players yet. Add the first name above.'
              : 'No players yet. They show up here as they buy in.'}
          </li>
        )}
        {game.players.map((player) => (
          <PlayerRow key={player.id} game={game} player={player}>
            {renderActions?.(player)}
          </PlayerRow>
        ))}
      </ul>
    </Section>
  );
}
