import { Card, CardContent } from '@/components/ui/Card';
import { useHistory } from '@/hooks/use-history';
import { formatDate } from '@/lib/formatters';
import { formatEuro } from '@/lib/money';

import { describePayout } from '@/components/sections/history/NightSummary';

interface NoGameStateProps {
  action?: React.ReactNode;
}

export default function NoGameState({ action }: NoGameStateProps) {
  const { data } = useHistory();
  const lastNight = data?.nights[0];
  const winner = lastNight?.results.find((result) => result.place === 1);

  return (
    <Card className="py-6">
      <CardContent className="flex flex-col items-start gap-3 px-5">
        <h2 className="text-xl font-bold">No game running</h2>
        {lastNight ? (
          <p className="text-muted-foreground">
            Last night, {formatDate(lastNight.startedAt)}:{' '}
            {formatEuro(lastNight.pot)} pot · {describePayout(lastNight)}
            {winner && (
              <>
                {' '}
                · {winner.playerName} finished{' '}
                {formatEuro(winner.net, { signed: true })}
              </>
            )}
            .
          </p>
        ) : (
          <p className="text-muted-foreground">
            When a game starts, the pot, players and results show up here live.
          </p>
        )}
        {action}
      </CardContent>
    </Card>
  );
}
