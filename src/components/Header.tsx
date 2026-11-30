import { Link, useLocation } from 'react-router-dom';

import { useAuth } from '@/hooks/use-auth';
import { useHistory } from '@/hooks/use-history';
import { pluralize } from '@/lib/formatters';
import { pot, totalBuyIns } from '@/lib/game';
import { formatEuro } from '@/lib/money';
import { cn } from '@/lib/utils';
import type { History, LiveGame } from '@/types';

const MAX_CHIPS = 24;

interface HeaderProps {
  game: LiveGame | null;
  actions?: React.ReactNode;
}

function allTimePot(history: History | null): number {
  return history?.nights.reduce((sum, night) => sum + night.pot, 0) ?? 0;
}

function potLabel(game: LiveGame | null): string {
  return game ? 'Pot' : 'All-time pot';
}

function potSubtitle(game: LiveGame | null, history: History | null): string {
  if (game) {
    const buyIns = totalBuyIns(game);
    if (game.players.length === 0) {
      return `Buy-in ${formatEuro(game.buyIn)} · add players to start`;
    }
    return `${pluralize(buyIns, 'buy-in')} × ${formatEuro(game.buyIn)} · ${pluralize(game.players.length, 'player')}`;
  }
  const gamesPlayed = history?.nights.length ?? 0;
  if (gamesPlayed === 0) {
    return 'No game running';
  }
  return `${pluralize(gamesPlayed, 'game')} played`;
}

export default function Header({ game, actions }: HeaderProps) {
  const { data: history } = useHistory();
  const { isOwner } = useAuth();
  const { pathname } = useLocation();
  const chipCount = game ? Math.min(totalBuyIns(game), MAX_CHIPS) : 0;
  const isHistory = pathname === '/history';

  return (
    <header className="bg-felt pt-[calc(env(safe-area-inset-top,0px)+1.25rem)] pb-6 text-felt-foreground">
      <div className="mx-auto flex max-w-180 flex-col gap-4 px-[max(1rem,env(safe-area-inset-left,0px))]">
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 font-display text-[0.85rem] font-bold tracking-[0.06em] whitespace-nowrap uppercase [font-stretch:80%] opacity-90 sm:text-base">
            Poker Night Ledger
          </span>
          <div className="flex flex-none gap-1.5">
            <HeaderLink to={isHistory ? '/' : '/history'} isActive={isHistory}>
              {isHistory ? 'Back to game' : 'History'}
            </HeaderLink>
            {isOwner && (
              <HeaderLink to="/settings" isActive={pathname === '/settings'}>
                Settings
              </HeaderLink>
            )}
            {actions}
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold tracking-[0.09em] uppercase opacity-75">
              {potLabel(game)}
            </div>
            <div
              className="font-display text-[clamp(3.2rem,14vw,5rem)] leading-[0.9] font-extrabold tracking-tight [font-stretch:75%]"
              aria-live="polite"
            >
              {formatEuro(game ? pot(game) : allTimePot(history))}
            </div>
            <div className="text-[0.92rem] opacity-85">
              {potSubtitle(game, history)}
            </div>
          </div>
          <div className="flex max-w-65 flex-wrap gap-1.5" aria-hidden="true">
            {Array.from({ length: chipCount }, (_, index) => (
              <span
                // Chips are identical and only ever appended or trimmed.
                key={index}
                className="size-4.5 rounded-full bg-felt-foreground opacity-90 shadow-[inset_0_0_0_3px_var(--felt),inset_0_0_0_5px_var(--felt-foreground)] motion-safe:last:animate-in motion-safe:last:zoom-in-50"
              />
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

const HEADER_PILL_CLASSES =
  'rounded-full border border-felt-foreground/40 px-3 py-1.5 text-[0.8rem] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-gold sm:px-3.5 sm:text-sm';

interface HeaderButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isActive?: boolean;
}

export function HeaderButton({
  isActive = false,
  className,
  ...props
}: HeaderButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      className={cn(
        HEADER_PILL_CLASSES,
        isActive
          ? 'bg-felt-foreground text-felt'
          : 'text-felt-foreground hover:bg-felt-foreground/10',
        className,
      )}
      {...props}
    />
  );
}

interface HeaderLinkProps {
  to: string;
  isActive?: boolean;
  children: React.ReactNode;
}

function HeaderLink({ to, isActive = false, children }: HeaderLinkProps) {
  return (
    <Link
      to={to}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        HEADER_PILL_CLASSES,
        isActive
          ? 'bg-felt-foreground text-felt'
          : 'text-felt-foreground hover:bg-felt-foreground/10',
      )}
    >
      {children}
    </Link>
  );
}
