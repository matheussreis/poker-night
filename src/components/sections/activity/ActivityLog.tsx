import Section from '@/components/Section';
import { formatTime, pluralize } from '@/lib/formatters';
import { canUndoEvent, findPlayerName } from '@/lib/game';
import { formatEuro } from '@/lib/money';
import type { GameEvent, LiveGame } from '@/types';

interface ActivityLogProps {
  game: LiveGame;
  onUndo?: (eventId: string) => void;
}

function describeEvent(game: LiveGame, event: GameEvent): string {
  const name = findPlayerName(game, event.playerId);
  if (event.kind === 'sale') {
    return `${name} sold ${pluralize(event.units, 'buy-in')} of chips to ${findPlayerName(game, event.toId)}`;
  }
  return event.kind === 'buyin' ? `${name} bought in` : `${name} rebought`;
}

export default function ActivityLog({ game, onUndo }: ActivityLogProps) {
  const events = [...game.events].reverse();

  return (
    <Section
      id="activity"
      title="Activity"
      hint={onUndo ? 'Undo anything entered by mistake.' : undefined}
    >
      <ul className="flex flex-col text-sm">
        {events.length === 0 && (
          <li className="text-muted-foreground">
            Buy-ins, rebuys and sales show up here.
          </li>
        )}
        {events.map((event) => (
          <li
            key={event.id}
            className="flex items-center gap-2.5 border-b border-dashed py-1.5"
          >
            <time
              dateTime={new Date(event.createdAt).toISOString()}
              className="flex-none whitespace-nowrap text-muted-foreground"
            >
              {formatTime(event.createdAt)}
            </time>
            <span className="min-w-0 flex-1 break-words">
              {describeEvent(game, event)}
            </span>
            <span className="flex-none font-semibold">
              {formatEuro(event.units * game.buyIn)}
            </span>
            {onUndo && canUndoEvent(event) && (
              <button
                type="button"
                className="px-1 text-xs text-muted-foreground underline hover:text-foreground"
                onClick={() => onUndo(event.id)}
              >
                Undo
              </button>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
