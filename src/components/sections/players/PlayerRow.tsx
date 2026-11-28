import { formatEuro } from '@/lib/money';
import { pluralize } from '@/lib/formatters';
import { playerStats } from '@/lib/game';
import { cn } from '@/lib/utils';
import type { LiveGame, Player } from '@/types';

interface PlayerRowProps {
  game: LiveGame;
  player: Player;
  children?: React.ReactNode;
}

export default function PlayerRow({ game, player, children }: PlayerRowProps) {
  const stats = playerStats(game, player.id);
  const spent = (stats.buys + stats.bought - stats.sold) * game.buyIn;

  return (
    <li className="flex flex-col gap-2.5 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-lg font-bold break-words [font-stretch:90%]">
            {player.name}
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Tag>{pluralize(stats.buys, 'buy-in')}</Tag>
            {stats.sold > 0 && (
              <Tag className="border-transparent bg-chip-soft text-chip">
                sold {stats.sold} ({formatEuro(stats.sold * game.buyIn)})
              </Tag>
            )}
            {stats.bought > 0 && (
              <Tag className="border-transparent bg-felt-soft text-felt dark:text-felt-foreground">
                bought {stats.bought} ({formatEuro(stats.bought * game.buyIn)})
              </Tag>
            )}
          </div>
        </div>
        <div className="flex-none text-right">
          <div className="font-display text-lg font-bold">
            {formatEuro(spent)}
          </div>
          <div className="text-xs text-muted-foreground">in so far</div>
        </div>
      </div>
      {children}
    </li>
  );
}

interface TagProps {
  className?: string;
  children: React.ReactNode;
}

function Tag({ className, children }: TagProps) {
  return (
    <span
      className={cn(
        'rounded-full border bg-background px-2 py-0.5 text-xs font-semibold text-muted-foreground',
        className,
      )}
    >
      {children}
    </span>
  );
}
