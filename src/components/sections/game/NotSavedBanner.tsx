import { Button } from '@/components/ui/Button';
import { useLiveGame } from '@/hooks/use-live-game';

export default function NotSavedBanner() {
  const { failedWrites, retryFailed, dismissFailed } = useLiveGame();

  if (failedWrites.length === 0) {
    return null;
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-chip-soft px-4 py-3 text-sm"
    >
      <div className="min-w-0">
        <strong className="text-chip">Not saved</strong>
        <ul className="mt-1 list-inside list-disc">
          {failedWrites.map((write) => (
            <li key={write.id}>{write.label}</li>
          ))}
        </ul>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={retryFailed}>
          Retry
        </Button>
        <Button size="sm" variant="ghost" onClick={dismissFailed}>
          Discard
        </Button>
      </div>
    </div>
  );
}
