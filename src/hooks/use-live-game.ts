import { useContext } from 'react';

import { LiveGameContext } from '@/context/live-game/context';

export function useLiveGame() {
  const context = useContext(LiveGameContext);
  if (!context) {
    throw new Error('useLiveGame must be used within a LiveGameProvider');
  }
  return context;
}
