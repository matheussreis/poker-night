import { lazy, Suspense, useState } from 'react';

import Footer from '@/components/Footer';
import Header, { HeaderButton } from '@/components/Header';
import OwnerStatus from '@/components/OwnerStatus';
import GameView from '@/components/sections/game/GameView';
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
  const { isOwner } = useAuth();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const canEditSettings = isOwner && game !== null && view === 'game';

  return (
    <>
      <Header
        game={game}
        view={view}
        onViewChange={setView}
        actions={
          canEditSettings && (
            <HeaderButton
              isActive={isSettingsOpen}
              aria-pressed={undefined}
              aria-expanded={isSettingsOpen}
              aria-controls="settings"
              onClick={() => setIsSettingsOpen((value) => !value)}
            >
              Settings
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
