import { Toaster } from '@/components/ui/Sonner';

export default function App() {
  return (
    <>
      <header className="bg-felt px-4 py-5 text-felt-foreground">
        <h1 className="text-base font-bold tracking-widest uppercase">
          Poker Night Ledger
        </h1>
      </header>
      <Toaster position="bottom-center" />
    </>
  );
}
