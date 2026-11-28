import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from '@/App';
import AuthProvider from '@/context/auth/provider';
import LiveGameProvider from '@/context/live-game/provider';
import ThemeProvider from '@/context/theme/provider';

import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <LiveGameProvider>
          <App />
        </LiveGameProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
