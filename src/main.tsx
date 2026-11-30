import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';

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
          <HashRouter>
            <App />
          </HashRouter>
        </LiveGameProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
