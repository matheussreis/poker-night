import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from '@/App';
import LiveGameProvider from '@/context/live-game/provider';
import ThemeProvider from '@/context/theme/provider';

import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <LiveGameProvider>
        <App />
      </LiveGameProvider>
    </ThemeProvider>
  </StrictMode>,
);
