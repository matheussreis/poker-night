import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { invalidateHistory } from '@/hooks/use-history';
import { findLiveGame } from '@/lib/api';
import { toUserMessage } from '@/lib/errors';
import { applyChange } from '@/lib/game';
import type { GameRow } from '@/lib/schemas';
import { supabase } from '@/lib/supabase';
import type { GameChange, LiveGame } from '@/types';

import { LiveGameContext } from './context';
import { gameRowToChange, subscribeToLiveGame } from './realtime';
import type { LiveGameStatus } from './types';

interface LiveGameProviderProps {
  children: React.ReactNode;
}

export default function LiveGameProvider({ children }: LiveGameProviderProps) {
  const [game, setGame] = useState<LiveGame | null>(null);
  const [status, setStatus] = useState<LiveGameStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const gameId = game?.id ?? null;

  const load = useCallback(async () => {
    try {
      const next = await findLiveGame();
      setGame(next);
      setStatus('ready');
      setError(null);
    } catch (loadError) {
      setError(toUserMessage(loadError));
      // Keep showing what we have if this was only a refresh.
      setStatus((previous) => (previous === 'ready' ? 'ready' : 'error'));
    }
  }, []);

  const reload = useCallback(() => {
    void load();
  }, [load]);

  const applyLocal = useCallback((change: GameChange) => {
    setGame((current) => (current ? applyChange(current, change) : current));
  }, []);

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
        setGame(null);
        invalidateHistory();
        return;
      }
      applyLocal(gameRowToChange(row));
    }

    const channel = subscribeToLiveGame({
      gameId,
      onChange: applyLocal,
      onGameRow: handleGameRow,
      onInvalidPayload: () => {
        toast.error('Got an update the app did not understand. Reloading.');
        void load();
      },
      onReconnect: () => void load(),
    });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [gameId, load, applyLocal]);

  const value = useMemo(
    () => ({ game, status, error, reload }),
    [game, status, error, reload],
  );

  return <LiveGameContext value={value}>{children}</LiveGameContext>;
}
