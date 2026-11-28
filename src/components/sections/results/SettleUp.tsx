import { Card, CardContent } from '@/components/ui/Card';
import { formatEuro } from '@/lib/money';
import { settleUp } from '@/lib/settle';
import type { ResultRow } from '@/types';

interface SettleUpProps {
  rows: ResultRow[];
  isFinal: boolean;
}

export default function SettleUp({ rows, isFinal }: SettleUpProps) {
  const transfers = isFinal
    ? settleUp(rows.map((row) => ({ name: row.player.name, net: row.net })))
    : [];

  return (
    <Card className="gap-3 py-4">
      <CardContent className="flex flex-col gap-3 px-4">
        <div>
          <h3 className="text-base font-bold">Settle up</h3>
          <p className="text-sm text-muted-foreground">
            If nobody paid in cash, these transfers square everyone.
          </p>
        </div>
        <ul className="flex flex-col gap-1 text-[0.9rem]">
          {!isFinal && (
            <li className="text-muted-foreground">Choose the payout first.</li>
          )}
          {isFinal && transfers.length === 0 && (
            <li className="text-muted-foreground">Nothing to settle.</li>
          )}
          {transfers.map((transfer) => (
            <li key={`${transfer.from}->${transfer.to}`}>
              <strong>{transfer.from}</strong> pays{' '}
              <strong>{transfer.to}</strong>{' '}
              <span className="font-bold text-positive">
                {formatEuro(transfer.amount)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
