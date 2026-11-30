import { lazy, Suspense, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import Footer from '@/components/Footer';
import Header, { HeaderButton } from '@/components/Header';
import OwnerStatus from '@/components/OwnerStatus';
import RequireOwner from '@/components/RequireOwner';
import GameView from '@/components/sections/game/GameView';
import SettingsPage from '@/components/sections/settings/SettingsPage';
import { Toaster } from '@/components/ui/Sonner';
import { useAuth } from '@/hooks/use-auth';
import { useLiveGame } from '@/hooks/use-live-game';

const HistoryView = lazy(
  () => import('@/components/sections/history/HistoryView'),
);

export default function App() {
  const { pathname } = useLocation();
  const { game } = useLiveGame();
  const { isOwner } = useAuth();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const canEditSettings = isOwner && game !== null && pathname === '/';

  return (
    <>
      <Header
        game={game}
        actions={
          canEditSettings && (
            <HeaderButton
              isActive={isSettingsOpen}
              aria-pressed={undefined}
              aria-expanded={isSettingsOpen}
              aria-controls="settings"
              onClick={() => setIsSettingsOpen((value) => !value)}
            >
              Game settings
            </HeaderButton>
          )
        }
      />
      <main className="mx-auto flex max-w-180 flex-col gap-7 px-[max(1rem,env(safe-area-inset-left,0px))] pt-5 pb-8">
        <Routes>
          <Route
            path="/"
            element={<GameView isSettingsOpen={isSettingsOpen} />}
          />
          <Route
            path="/history"
            element={
              <Suspense
                fallback={
                  <p className="text-muted-foreground">Loading history…</p>
                }
              >
                <HistoryView />
              </Suspense>
            }
          />
          <Route
            path="/settings"
            element={
              <RequireOwner>
                <SettingsPage />
              </RequireOwner>
            }
          />
          {/* Catches stray fragments (e.g. a leftover auth redirect) and sends them home. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer>
        <OwnerStatus />
      </Footer>
      <Toaster position="bottom-center" />
    </>
  );
}
