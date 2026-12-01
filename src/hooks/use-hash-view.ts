import { useCallback, useSyncExternalStore } from 'react';

export type View = 'game' | 'history' | 'settings';

function readView(): View {
  if (window.location.hash === '#history') {
    return 'history';
  }
  if (window.location.hash === '#settings') {
    return 'settings';
  }
  return 'game';
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function useHashView() {
  const view = useSyncExternalStore(subscribe, readView);

  const setView = useCallback((next: View) => {
    if (next !== 'game') {
      window.location.hash = next;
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
