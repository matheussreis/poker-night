import type { PostgrestError, Session } from '@supabase/supabase-js';

import { CHIP_COLORS } from '@/constants';
import type {
  ChipDenomination,
  GameEvent,
  GameResultInput,
  GameSettings,
  History,
  LiveGame,
  Player,
} from '@/types';

import { ApiError } from './errors';
import {
  toChipDenomination,
  toLeaderboardEntry,
  toLiveGame,
  toNight,
} from './mappers';
import {
  chipDenominationDefaultRowSchema,
  defaultBuyInRowSchema,
  leaderboardRowSchema,
  liveGameRowSchema,
  nightRowSchema,
} from './schemas';
import { supabase } from './supabase';

// Explicit FK hints: games ↔ players has several relationships (game_id,
// first/second place, and events as a junction), so PostgREST needs them.
const LIVE_GAME_SELECT =
  '*, players!players_game_id_fkey(*), events!events_game_id_fkey(*),' +
  ' chip_denominations:game_chip_denominations!game_chip_denominations_game_id_fkey(*)';
const NIGHT_SELECT =
  '*, game_results(*),' +
  ' chip_denominations:game_chip_denominations!game_chip_denominations_game_id_fkey(*)';

function check(error: PostgrestError | null): void {
  if (error) {
    throw new ApiError(error.code, error.message);
  }
}

export async function findLiveGame(): Promise<LiveGame | null> {
  const { data, error } = await supabase
    .from('games')
    .select(LIVE_GAME_SELECT)
    .eq('status', 'live')
    .maybeSingle();
  check(error);
  if (!data) {
    return null;
  }
  return toLiveGame(liveGameRowSchema.parse(data));
}

export async function getHistory(): Promise<History> {
  const [nights, leaderboard] = await Promise.all([
    supabase
      .from('games')
      .select(NIGHT_SELECT)
      .eq('status', 'ended')
      .order('ended_at', { ascending: false }),
    supabase.from('leaderboard').select('*').order('net', { ascending: false }),
  ]);
  check(nights.error);
  check(leaderboard.error);
  return {
    nights: nightRowSchema.array().parse(nights.data).map(toNight),
    leaderboard: leaderboardRowSchema
      .array()
      .parse(leaderboard.data)
      .map(toLeaderboardEntry)
      .sort((a, b) => b.net - a.net || b.wins - a.wins),
  };
}

interface CreateGameOptions {
  id: string;
  buyIn: number;
}

export async function createGame({
  id,
  buyIn,
}: CreateGameOptions): Promise<void> {
  const { error } = await supabase
    .from('games')
    .upsert(
      { id, buy_in: buyIn },
      { onConflict: 'id', ignoreDuplicates: true },
    );
  check(error);
}

export async function updateGameSettings(
  gameId: string,
  settings: Partial<GameSettings>,
): Promise<void> {
  const { buyIn, payout } = settings;
  const { error } = await supabase
    .from('games')
    .update({
      ...(buyIn === undefined ? {} : { buy_in: buyIn }),
      ...(payout === undefined
        ? {}
        : {
            payout_mode: payout.mode,
            split_pct: payout.pct,
            first_player_id: payout.firstId,
            second_player_id: payout.secondId,
          }),
    })
    .eq('id', gameId);
  check(error);
}

export async function getDefaultBuyIn(): Promise<number> {
  const { data, error } = await supabase
    .from('game_settings_defaults')
    .select('*')
    .single();
  check(error);
  return defaultBuyInRowSchema.parse(data).buy_in;
}

export async function updateDefaultBuyIn(buyIn: number): Promise<void> {
  const { error } = await supabase
    .from('game_settings_defaults')
    .update({ buy_in: buyIn })
    .eq('id', true);
  check(error);
}

export async function getChipDefaults(): Promise<ChipDenomination[]> {
  const { data, error } = await supabase
    .from('chip_denomination_defaults')
    .select('*');
  check(error);
  return chipDenominationDefaultRowSchema
    .array()
    .parse(data)
    .map(toChipDenomination)
    .sort(
      (a, b) => CHIP_COLORS.indexOf(a.color) - CHIP_COLORS.indexOf(b.color),
    );
}

export async function updateChipDefault(
  id: string,
  changes: Partial<Pick<ChipDenomination, 'quantity' | 'value'>>,
): Promise<void> {
  const { error } = await supabase
    .from('chip_denomination_defaults')
    .update(changes)
    .eq('id', id);
  check(error);
}

export async function updateGameChipDenomination(
  id: string,
  changes: Partial<Pick<ChipDenomination, 'quantity' | 'value'>>,
): Promise<void> {
  const { error } = await supabase
    .from('game_chip_denominations')
    .update(changes)
    .eq('id', id);
  check(error);
}

// Inserts use ON CONFLICT (id) DO NOTHING: ids are client-generated, so
// retrying a write that actually landed is a no-op instead of an error.

export async function createPlayer(
  gameId: string,
  player: Player,
): Promise<void> {
  const { error } = await supabase
    .from('players')
    .upsert(
      { id: player.id, game_id: gameId, name: player.name.trim() },
      { onConflict: 'id', ignoreDuplicates: true },
    );
  check(error);
}

export async function deletePlayer(playerId: string): Promise<void> {
  const { error } = await supabase.from('players').delete().eq('id', playerId);
  check(error);
}

export async function createEvent(
  gameId: string,
  event: GameEvent,
): Promise<void> {
  const { error } = await supabase.from('events').upsert(
    {
      id: event.id,
      game_id: gameId,
      kind: event.kind,
      player_id: event.playerId,
      to_player_id: event.kind === 'sale' ? event.toId : null,
      units: event.units,
      created_at: new Date(event.createdAt).toISOString(),
    },
    { onConflict: 'id', ignoreDuplicates: true },
  );
  check(error);
}

export async function deleteEvent(eventId: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', eventId);
  check(error);
}

/** Deletes the game's players; their events cascade. The game stays live. */
export async function resetGame(gameId: string): Promise<void> {
  const { error } = await supabase
    .from('players')
    .delete()
    .eq('game_id', gameId);
  check(error);
}

/** Deletes the game outright (players/events/chips cascade). Used to undo an accidental start. */
export async function deleteGame(gameId: string): Promise<void> {
  const { error } = await supabase.from('games').delete().eq('id', gameId);
  check(error);
}

export async function endGame(
  gameId: string,
  results: GameResultInput[],
): Promise<void> {
  const { error } = await supabase.rpc('end_game', {
    p_game_id: gameId,
    p_results: results.map((row) => ({ ...row })),
  });
  check(error);
}

export async function checkIsOwner(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_owner');
  check(error);
  return data === true;
}

export async function requestOtp(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { shouldCreateUser: false },
  });
  if (error) {
    throw new ApiError(error.code ?? 'auth', error.message);
  }
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new ApiError(error.code ?? 'auth', error.message);
  }
}

/** Calls back with the current session now and on every change. */
export function subscribeToAuth(
  onChange: (session: Session | null) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    onChange(session);
  });
  return () => data.subscription.unsubscribe();
}
