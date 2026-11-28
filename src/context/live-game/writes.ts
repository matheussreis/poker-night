import type { LiveGame } from '@/types';

/**
 * One optimistic owner action. `apply` runs locally right away, `send`
 * persists it, and `revert` undoes `apply` if `send` fails. Both are pure
 * functions of the current game, so they compose with Realtime changes that
 * arrive in between.
 */
export interface Write {
  id: string;
  label: string;
  apply: (game: LiveGame | null) => LiveGame | null;
  revert: (game: LiveGame | null) => LiveGame | null;
  send: () => Promise<void>;
}

export function applyWrites(
  game: LiveGame | null,
  writes: Iterable<Write>,
): LiveGame | null {
  let next = game;
  for (const write of writes) {
    next = write.apply(next);
  }
  return next;
}
