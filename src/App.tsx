import { lazy, Suspense, useEffect, useState } from 'react';

import Footer from '@/components/Footer';
import Header, { HeaderButton } from '@/components/Header';
import OwnerStatus from '@/components/OwnerStatus';
import GameView from '@/components/sections/game/GameView';
import SettingsPage from '@/components/sections/settings/SettingsPage';
import { Toaster } from '@/components/ui/Sonner';
import { useAuth } from '@/hooks/use-auth';
import { useHashView } from '@/hooks/use-hash-view';
import { useLiveGame } from '@/hooks/use-live-game';

const HistoryView = lazy(
  () => import('@/components/sections/history/HistoryView'),
);

export default function App() {
  const { view, setView } = useHashView();
  const { game } = useLiveGame();
  const { isOwner, isChecking } = useAuth();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const canEditSettings = isOwner && game !== null && view === 'game';

  // Bounce away from the settings view once we know for sure it's not ours —
  // isChecking only clears after both the session and the owner check land.
  useEffect(() => {
    if (view === 'settings' && !isChecking && !isOwner) {
      setView('game');
    }
  }, [view, isChecking, isOwner, setView]);

  return (
    <>
      <Header
        game={game}
        view={view}
        onViewChange={setView}
        isOwner={isOwner}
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
        {view === 'history' ? (
          <Suspense
            fallback={<p className="text-muted-foreground">Loading history…</p>}
          >
            <HistoryView />
          </Suspense>
        ) : view === 'settings' ? (
          isChecking ? (
            <p className="text-muted-foreground">Checking access…</p>
          ) : isOwner ? (
            <SettingsPage />
          ) : null
        ) : (
          <GameView isSettingsOpen={isSettingsOpen} />
        )}
      </main>
      <Footer>
        <OwnerStatus />
      </Footer>
      <Toaster position="bottom-center" />
    </>
  );
}
