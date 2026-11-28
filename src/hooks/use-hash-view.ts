import { useCallback, useSyncExternalStore } from 'react';

export type View = 'game' | 'history';

function readView(): View {
  return window.location.hash === '#history' ? 'history' : 'game';
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function useHashView() {
  const view = useSyncExternalStore(subscribe, readView);

  const setView = useCallback((next: View) => {
    if (next === 'history') {
      window.location.hash = 'history';
      return;
    }
    // Drop the hash entirely so the game URL stays clean.
    history.pushState(
      null,
      '',
      window.location.pathname + window.location.search,
    );
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }, []);

  return { view, setView };
}
