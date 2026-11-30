import type { RealtimeChannel } from '@supabase/supabase-js';

import {
  toChipDenomination,
  toGameEvent,
  toGameSettings,
  toPlayer,
} from '@/lib/mappers';
import {
  deletedRowSchema,
  eventRowSchema,
  gameChipDenominationRowSchema,
  gameRowSchema,
  playerRowSchema,
  type GameRow,
} from '@/lib/schemas';
import { supabase } from '@/lib/supabase';
import type { GameChange } from '@/types';

interface SubscribeOptions {
  gameId: string | null;
  onChange: (change: GameChange) => void;
  onGameRow: (row: GameRow) => void;
  onGameDeleted: (id: string) => void;
  onInvalidPayload: () => void;
  onReconnect: () => void;
}

/**
 * One channel per live game. `games` is unfiltered (one row per night) so a
 * viewer sitting on "No game running" sees a new game start. DELETEs can't be
 * filtered by Realtime and only carry the id; unknown ids are no-ops.
 */
export function subscribeToLiveGame({
  gameId,
  onChange,
  onGameRow,
  onGameDeleted,
  onInvalidPayload,
  onReconnect,
}: SubscribeOptions): RealtimeChannel {
  const filter = gameId ? `game_id=eq.${gameId}` : undefined;
  let hasSubscribed = false;

  const channel = supabase
    .channel(`live-game:${gameId ?? 'none'}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'games' },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const parsed = deletedRowSchema.safeParse(payload.old);
          if (parsed.success) {
            onGameDeleted(parsed.data.id);
          }
          return;
        }
        const parsed = gameRowSchema.safeParse(payload.new);
        if (!parsed.success) {
          onInvalidPayload();
          return;
        }
        onGameRow(parsed.data);
      },
    );

  if (gameId) {
    channel
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'players', filter },
        (payload) => {
          const parsed = playerRowSchema.safeParse(payload.new);
          if (!parsed.success) {
            onInvalidPayload();
            return;
          }
          onChange({ type: 'upsert-player', player: toPlayer(parsed.data) });
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'players', filter },
        (payload) => {
          const parsed = playerRowSchema.safeParse(payload.new);
          if (!parsed.success) {
            onInvalidPayload();
            return;
          }
          onChange({ type: 'upsert-player', player: toPlayer(parsed.data) });
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'events', filter },
        (payload) => {
          const parsed = eventRowSchema.safeParse(payload.new);
          if (!parsed.success) {
            onInvalidPayload();
            return;
          }
          onChange({ type: 'upsert-event', event: toGameEvent(parsed.data) });
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'game_chip_denominations',
          filter,
        },
        (payload) => {
          const parsed = gameChipDenominationRowSchema.safeParse(payload.new);
          if (!parsed.success) {
            onInvalidPayload();
            return;
          }
          onChange({
            type: 'upsert-chip-denomination',
            denomination: toChipDenomination(parsed.data),
          });
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_chip_denominations',
          filter,
        },
        (payload) => {
          const parsed = gameChipDenominationRowSchema.safeParse(payload.new);
          if (!parsed.success) {
            onInvalidPayload();
            return;
          }
          onChange({
            type: 'upsert-chip-denomination',
            denomination: toChipDenomination(parsed.data),
          });
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'players' },
        (payload) => {
          const parsed = deletedRowSchema.safeParse(payload.old);
          if (parsed.success) {
            onChange({ type: 'delete-player', id: parsed.data.id });
          }
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'events' },
        (payload) => {
          const parsed = deletedRowSchema.safeParse(payload.old);
          if (parsed.success) {
            onChange({ type: 'delete-event', id: parsed.data.id });
          }
        },
      );
  }

  channel.subscribe((status) => {
    if (status !== 'SUBSCRIBED') {
      return;
    }
    // Rejoining after a drop: refetch to cover anything missed meanwhile.
    if (hasSubscribed) {
      onReconnect();
    }
    hasSubscribed = true;
  });

  return channel;
}

export function gameRowToChange(row: GameRow): GameChange {
  return { type: 'update-settings', settings: toGameSettings(row) };
}
