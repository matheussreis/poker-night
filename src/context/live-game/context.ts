import { createContext } from 'react';

import type { LiveGameContextType } from './types';

export const LiveGameContext = createContext<LiveGameContextType | undefined>(
  undefined,
);
