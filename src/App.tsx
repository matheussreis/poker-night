import { lazy, Suspense } from 'react';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import GameView from '@/components/sections/game/GameView';
import { Toaster } from '@/components/ui/Sonner';
import { useHashView } from '@/hooks/use-hash-view';
import { useLiveGame } from '@/hooks/use-live-game';

const HistoryView = lazy(
  () => import('@/components/sections/history/HistoryView'),
);

export default function App() {
  const { view, setView } = useHashView();
  const { game } = useLiveGame();

  return (
    <>
      <Header game={game} view={view} onViewChange={setView} />
      <main className="mx-auto flex max-w-180 flex-col gap-7 px-[max(1rem,env(safe-area-inset-left,0px))] pt-5 pb-8">
        {view === 'history' ? (
          <Suspense
            fallback={<p className="text-muted-foreground">Loading history…</p>}
          >
            <HistoryView />
          </Suspense>
        ) : (
          <GameView />
        )}
      </main>
      <Footer />
      <Toaster position="bottom-center" />
    </>
  );
}
