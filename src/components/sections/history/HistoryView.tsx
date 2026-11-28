import { RefreshCw } from 'lucide-react';

import Section from '@/components/Section';
import { Button } from '@/components/ui/Button';
import { useHistory } from '@/hooks/use-history';
import { pluralize } from '@/lib/formatters';
import { formatEuro } from '@/lib/money';
import type { History } from '@/types';

import Leaderboard from './Leaderboard';
import NightsList from './NightsList';

function statusText(data: History | null, isLoading: boolean): string {
  if (!data) {
    return isLoading ? 'Loading history…' : '';
  }
  if (data.nights.length === 0) {
    return 'No games saved yet. Ended games show up here.';
  }
  const total = data.nights.reduce((sum, night) => sum + night.pot, 0);
  return `${pluralize(data.nights.length, 'night')} · ${formatEuro(total)} played in total`;
}

export default function HistoryView() {
  const { data, isLoading, error, refresh } = useHistory();

  return (
    <Section
      id="history"
      title="Game history"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={refresh}
          disabled={isLoading}
        >
          <RefreshCw
            aria-hidden="true"
            className={isLoading ? 'motion-safe:animate-spin' : undefined}
          />
          Refresh
        </Button>
      }
    >
      {error ? (
        <p role="alert" className="text-sm text-chip">
          Could not load the history. {error}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {statusText(data, isLoading)}
        </p>
      )}
      {data && data.nights.length > 0 && (
        <div className="flex flex-col gap-5">
          <Leaderboard entries={data.leaderboard} />
          <NightsList nights={data.nights} />
        </div>
      )}
    </Section>
  );
}
