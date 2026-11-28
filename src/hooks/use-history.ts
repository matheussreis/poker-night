import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { getHistory } from '@/lib/api';
import { toUserMessage } from '@/lib/errors';
import type { History } from '@/types';

type HistoryState =
  | { status: 'idle' }
  | { status: 'loading'; previous: History | null }
  | { status: 'ready'; data: History }
  | { status: 'error'; message: string };

// One cache shared by the History view and the "last night" card.
let state: HistoryState = { status: 'idle' };
const listeners = new Set<() => void>();

function setState(next: HistoryState): void {
  state = next;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): HistoryState {
  return state;
}

async function loadHistory(): Promise<void> {
  const previous = state.status === 'ready' ? state.data : null;
  setState({ status: 'loading', previous });
  try {
    setState({ status: 'ready', data: await getHistory() });
  } catch (error) {
    setState({ status: 'error', message: toUserMessage(error) });
  }
}

/** Marks the cache stale; the next reader refetches. */
export function invalidateHistory(): void {
  if (listeners.size > 0) {
    void loadHistory();
    return;
  }
  setState({ status: 'idle' });
}

export function useHistory() {
  const current = useSyncExternalStore(subscribe, getSnapshot);

  useEffect(() => {
    if (state.status === 'idle') {
      void loadHistory();
    }
  }, [current.status]);

  const refresh = useCallback(() => {
    void loadHistory();
  }, []);

  let data: History | null = null;
  if (current.status === 'ready') {
    data = current.data;
  } else if (current.status === 'loading') {
    data = current.previous;
  }

  return {
    data,
    isLoading: current.status === 'loading' || current.status === 'idle',
    error: current.status === 'error' ? current.message : null,
    refresh,
  };
}
