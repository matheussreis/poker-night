import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { DEFAULT_BUY_IN, MAX_BUY_IN, MIN_BUY_IN } from '@/constants';
import { useAuth } from '@/hooks/use-auth';
import { invalidateHistory } from '@/hooks/use-history';
import {
  createEvent,
  createGame,
  createPlayer,
  deleteEvent,
  deleteGame,
  deletePlayer,
  endGame as saveEndedGame,
  findLiveGame,
  getDefaultBuyIn,
  resetGame,
  updateGameChipDenomination,
  updateGameSettings,
} from '@/lib/api';
import { GameError, toUserMessage } from '@/lib/errors';
import {
  applyChange,
  canRemovePlayer,
  canUndoEvent,
  clampUnits,
  findPlayerName,
  isNameTaken,
  validateForEnd,
} from '@/lib/game';
import { formatEuro, round2 } from '@/lib/money';
import { buildResults } from '@/lib/results';
import type { GameRow } from '@/lib/schemas';
import { supabase } from '@/lib/supabase';
import type {
  ChipDenomination,
  GameChange,
  GameEvent,
  LiveGame,
  PayoutConfig,
  Player,
} from '@/types';

import { LiveGameContext } from './context';
import { gameRowToChange, subscribeToLiveGame } from './realtime';
import type { LiveGameStatus, SellOptions } from './types';
import { applyWrites, type Write } from './writes';

function newId(): string {
  return crypto.randomUUID();
}

function withChanges(...changes: GameChange[]) {
  return (game: LiveGame | null): LiveGame | null => {
    if (!game) {
      return game;
    }
    return changes.reduce(applyChange, game);
  };
}

interface LiveGameProviderProps {
  children: React.ReactNode;
}

export default function LiveGameProvider({ children }: LiveGameProviderProps) {
  const { isOwner } = useAuth();
  const [game, setGame] = useState<LiveGame | null>(null);
  const [status, setStatus] = useState<LiveGameStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [failedWrites, setFailedWrites] = useState<Write[]>([]);
  const [isEnding, setIsEnding] = useState(false);

  // The ref is the source of truth so back-to-back actions (before React
  // re-renders) and Realtime changes all build on the latest state.
  const gameRef = useRef<LiveGame | null>(null);
  const inFlightRef = useRef(new Map<string, Write>());
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const defaultBuyInRef = useRef(DEFAULT_BUY_IN);
  const gameId = game?.id ?? null;

  useEffect(() => {
    let isCurrent = true;
    getDefaultBuyIn()
      .then((value) => {
        if (isCurrent) {
          defaultBuyInRef.current = value;
        }
      })
      .catch(() => {
        // Keep the fallback constant; starting a game still works.
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  const commit = useCallback(
    (update: (current: LiveGame | null) => LiveGame | null) => {
      const next = update(gameRef.current);
      gameRef.current = next;
      setGame(next);
    },
    [],
  );

  const load = useCallback(async () => {
    try {
      const next = await findLiveGame();
      // Keep writes that haven't landed yet on top of the fresh copy.
      commit(() => applyWrites(next, inFlightRef.current.values()));
      setStatus('ready');
      setError(null);
    } catch (loadError) {
      setError(toUserMessage(loadError));
      setStatus((previous) => (previous === 'ready' ? 'ready' : 'error'));
    }
  }, [commit]);

  const reload = useCallback(() => {
    void load();
  }, [load]);

  const applyLocal = useCallback(
    (change: GameChange) => commit(withChanges(change)),
    [commit],
  );

  useEffect(() => {
    // Fetching from Supabase is the external sync; state is set after await.
    // oxlint-disable-next-line react/set-state-in-effect
    void load();
  }, [load]);

  // Realtime can miss changes while a phone is asleep; refetch on return.
  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === 'visible') {
        void load();
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, [load]);

  useEffect(() => {
    function handleGameRow(row: GameRow) {
      if (row.id !== gameId) {
        if (row.status === 'live') {
          void load();
        }
        return;
      }
      if (row.status === 'ended') {
        commit(() => null);
        invalidateHistory();
        return;
      }
      applyLocal(gameRowToChange(row));
    }

    const channel = subscribeToLiveGame({
      gameId,
      onChange: applyLocal,
      onGameRow: handleGameRow,
      onGameDeleted: (id) => {
        if (id === gameId) {
          commit(() => null);
        }
      },
      onInvalidPayload: () => {
        toast.error('Got an update the app did not understand. Reloading.');
        void load();
      },
      onReconnect: () => void load(),
    });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [gameId, load, applyLocal, commit]);

  /** Applies a write now, sends it in order, rolls it back if it fails. */
  const run = useCallback(
    (write: Write) => {
      commit(write.apply);
      inFlightRef.current.set(write.id, write);
      queueRef.current = queueRef.current.then(async () => {
        try {
          await write.send();
        } catch (sendError) {
          commit(write.revert);
          setFailedWrites((current) => [
            ...current.filter((failed) => failed.id !== write.id),
            write,
          ]);
          toast.error(`Not saved: ${write.label}`, {
            description: toUserMessage(sendError),
          });
        } finally {
          inFlightRef.current.delete(write.id);
        }
      });
    },
    [commit],
  );

  const retryFailed = useCallback(() => {
    const writes = failedWrites;
    setFailedWrites([]);
    for (const write of writes) {
      run(write);
    }
  }, [failedWrites, run]);

  const dismissFailed = useCallback(() => setFailedWrites([]), []);

  const startGame = useCallback(() => {
    if (!isOwner || gameRef.current) {
      return;
    }
    const id = newId();
    const fresh: LiveGame = {
      id,
      buyIn: defaultBuyInRef.current,
      startedAt: Date.now(),
      players: [],
      events: [],
      payout: { mode: 'wta', firstId: null, secondId: null, pct: 50 },
      // The seed_chip_denominations trigger fills this in server-side;
      // the Realtime INSERT subscription backfills it within one round trip.
      chipDenominations: [],
    };
    run({
      id: `start-${id}`,
      label: 'Start game',
      apply: (current) => current ?? fresh,
      revert: (current) => (current?.id === id ? null : current),
      send: () => createGame({ id, buyIn: fresh.buyIn }),
    });
  }, [isOwner, run]);

  const addPlayer = useCallback(
    (rawName: string) => {
      const current = gameRef.current;
      if (!isOwner || !current) {
        return false;
      }
      const name = rawName.trim();
      if (!name) {
        toast.error(toUserMessage(new GameError('name-empty')));
        return false;
      }
      if (isNameTaken(current.players, name)) {
        toast.error(`${name} is already at the table.`);
        return false;
      }
      const player: Player = { id: newId(), name };
      const buyIn: GameEvent = {
        id: newId(),
        createdAt: Date.now(),
        kind: 'buyin',
        playerId: player.id,
        units: 1,
      };
      const targetGameId = current.id;
      run({
        id: player.id,
        label: `Add ${name}`,
        apply: withChanges(
          { type: 'upsert-player', player },
          { type: 'upsert-event', event: buyIn },
        ),
        revert: withChanges({ type: 'delete-player', id: player.id }),
        send: async () => {
          await createPlayer(targetGameId, player);
          try {
            await createEvent(targetGameId, buyIn);
          } catch (eventError) {
            // Don't leave a player at the table without their buy-in.
            await Promise.allSettled([deletePlayer(player.id)]);
            throw eventError;
          }
        },
      });
      return true;
    },
    [isOwner, run],
  );

  const recordEvent = useCallback(
    (event: GameEvent, label: string) => {
      const current = gameRef.current;
      if (!current) {
        return;
      }
      const targetGameId = current.id;
      run({
        id: event.id,
        label,
        apply: withChanges({ type: 'upsert-event', event }),
        revert: withChanges({ type: 'delete-event', id: event.id }),
        send: () => createEvent(targetGameId, event),
      });
    },
    [run],
  );

  const rebuy = useCallback(
    (playerId: string) => {
      const current = gameRef.current;
      if (!isOwner || !current) {
        return;
      }
      recordEvent(
        {
          id: newId(),
          createdAt: Date.now(),
          kind: 'rebuy',
          playerId,
          units: 1,
        },
        `Rebuy for ${findPlayerName(current, playerId)}`,
      );
    },
    [isOwner, recordEvent],
  );

  const sell = useCallback(
    ({ sellerId, buyerId, units }: SellOptions) => {
      const current = gameRef.current;
      if (!isOwner || !current || sellerId === buyerId) {
        return;
      }
      const seller = findPlayerName(current, sellerId);
      const buyer = findPlayerName(current, buyerId);
      const clamped = clampUnits(units);
      recordEvent(
        {
          id: newId(),
          createdAt: Date.now(),
          kind: 'sale',
          playerId: sellerId,
          toId: buyerId,
          units: clamped,
        },
        `${seller} sells chips to ${buyer}`,
      );
      toast.success(
        `${seller} sold ${formatEuro(clamped * current.buyIn)} of chips to ${buyer}`,
      );
    },
    [isOwner, recordEvent],
  );

  const undo = useCallback(
    (eventId: string) => {
      const event = gameRef.current?.events.find(
        (candidate) => candidate.id === eventId,
      );
      if (!isOwner || !event || !canUndoEvent(event)) {
        return;
      }
      run({
        id: `undo-${eventId}`,
        label: 'Undo',
        apply: withChanges({ type: 'delete-event', id: eventId }),
        revert: withChanges({ type: 'upsert-event', event }),
        send: () => deleteEvent(eventId),
      });
      toast('Undone');
    },
    [isOwner, run],
  );

  const removePlayer = useCallback(
    (playerId: string) => {
      const current = gameRef.current;
      const player = current?.players.find(
        (candidate) => candidate.id === playerId,
      );
      if (!isOwner || !current || !player) {
        return;
      }
      if (!canRemovePlayer(current, playerId)) {
        return;
      }
      const events = current.events.filter(
        (event) => event.playerId === playerId,
      );
      const { payout } = current;
      run({
        id: `remove-${playerId}`,
        label: `Remove ${player.name}`,
        apply: withChanges({ type: 'delete-player', id: playerId }),
        revert: (latest) => {
          if (!latest) {
            return latest;
          }
          const restored = withChanges(
            { type: 'upsert-player', player },
            ...events.map((event) => ({
              type: 'upsert-event' as const,
              event,
            })),
          )(latest);
          if (!restored) {
            return restored;
          }
          return applyChange(restored, {
            type: 'update-settings',
            settings: {
              payout: {
                ...restored.payout,
                firstId: restored.payout.firstId ?? payout.firstId,
                secondId: restored.payout.secondId ?? payout.secondId,
              },
            },
          });
        },
        send: () => deletePlayer(playerId),
      });
    },
    [isOwner, run],
  );

  const setBuyIn = useCallback(
    (value: number) => {
      const current = gameRef.current;
      const buyIn = round2(value);
      if (!isOwner || !current || buyIn === current.buyIn) {
        return;
      }
      if (!(buyIn >= MIN_BUY_IN && buyIn <= MAX_BUY_IN)) {
        toast.error(
          `The buy-in must be between ${formatEuro(MIN_BUY_IN)} and ${formatEuro(MAX_BUY_IN)}.`,
        );
        return;
      }
      const previous = current.buyIn;
      const targetGameId = current.id;
      run({
        id: newId(),
        label: `Buy-in ${formatEuro(buyIn)}`,
        apply: withChanges({ type: 'update-settings', settings: { buyIn } }),
        revert: withChanges({
          type: 'update-settings',
          settings: { buyIn: previous },
        }),
        send: () => updateGameSettings(targetGameId, { buyIn }),
      });
    },
    [isOwner, run],
  );

  const setPayout = useCallback(
    (next: PayoutConfig) => {
      const current = gameRef.current;
      if (!isOwner || !current) {
        return;
      }
      const payout: PayoutConfig = {
        ...next,
        secondId: next.secondId === next.firstId ? null : next.secondId,
      };
      const previous = current.payout;
      const targetGameId = current.id;
      run({
        id: newId(),
        label: 'Payout',
        apply: withChanges({ type: 'update-settings', settings: { payout } }),
        revert: withChanges({
          type: 'update-settings',
          settings: { payout: previous },
        }),
        send: () => updateGameSettings(targetGameId, { payout }),
      });
    },
    [isOwner, run],
  );

  const setChipDenomination = useCallback(
    (denomination: ChipDenomination) => {
      const current = gameRef.current;
      if (!isOwner || !current) {
        return;
      }
      const previous = current.chipDenominations.find(
        (candidate) => candidate.id === denomination.id,
      );
      if (!previous) {
        return;
      }
      run({
        id: denomination.id,
        label: `${denomination.color} chips`,
        apply: withChanges({ type: 'upsert-chip-denomination', denomination }),
        revert: withChanges({
          type: 'upsert-chip-denomination',
          denomination: previous,
        }),
        send: () =>
          updateGameChipDenomination(denomination.id, {
            quantity: denomination.quantity,
            value: denomination.value,
          }),
      });
    },
    [isOwner, run],
  );

  const reset = useCallback(() => {
    const snapshot = gameRef.current;
    if (!isOwner || !snapshot) {
      return;
    }
    run({
      id: newId(),
      label: 'Reset game',
      apply: withChanges({ type: 'reset' }),
      revert: (latest) => (latest?.id === snapshot.id ? snapshot : latest),
      send: () => resetGame(snapshot.id),
    });
    toast('Game reset');
  }, [isOwner, run]);

  const cancelGame = useCallback(() => {
    const snapshot = gameRef.current;
    if (!isOwner || !snapshot) {
      return;
    }
    run({
      id: `cancel-${snapshot.id}`,
      label: 'Cancel game',
      apply: () => null,
      revert: (latest) => (latest === null ? snapshot : latest),
      send: () => deleteGame(snapshot.id),
    });
    toast('Game cancelled');
  }, [isOwner, run]);

  const endGame = useCallback(async () => {
    if (!isOwner) {
      return false;
    }
    setIsEnding(true);
    try {
      // Let queued writes land first so the server sees the same night.
      await queueRef.current;
      const current = gameRef.current;
      if (!current) {
        return false;
      }
      if (inFlightRef.current.size > 0 || failedWrites.length > 0) {
        toast.error('Some changes are not saved yet. Retry them first.');
        return false;
      }
      const validation = validateForEnd(current);
      if (!validation.ok) {
        toast.error(toUserMessage(new GameError(validation.reason)));
        return false;
      }
      await saveEndedGame(current.id, buildResults(current));
      commit(() => null);
      invalidateHistory();
      toast.success('Game saved to history');
      return true;
    } catch (endError) {
      toast.error('Could not end the game. It is still here.', {
        description: toUserMessage(endError),
      });
      return false;
    } finally {
      setIsEnding(false);
    }
  }, [isOwner, failedWrites.length, commit]);

  const failedSummary = useMemo(
    () => failedWrites.map(({ id, label }) => ({ id, label })),
    [failedWrites],
  );

  const value = useMemo(
    () => ({
      game,
      status,
      error,
      failedWrites: failedSummary,
      isEnding,
      reload,
      retryFailed,
      dismissFailed,
      startGame,
      addPlayer,
      rebuy,
      sell,
      undo,
      removePlayer,
      setBuyIn,
      setPayout,
      setChipDenomination,
      reset,
      cancelGame,
      endGame,
    }),
    [
      game,
      status,
      error,
      failedSummary,
      isEnding,
      reload,
      retryFailed,
      dismissFailed,
      startGame,
      addPlayer,
      rebuy,
      sell,
      undo,
      removePlayer,
      setBuyIn,
      setPayout,
      setChipDenomination,
      reset,
      cancelGame,
      endGame,
    ],
  );

  return <LiveGameContext value={value}>{children}</LiveGameContext>;
}
