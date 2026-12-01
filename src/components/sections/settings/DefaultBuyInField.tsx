import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Card, CardContent } from '@/components/ui/Card';
import { Label } from '@/components/ui/Label';
import { MAX_BUY_IN, MIN_BUY_IN } from '@/constants';
import { getDefaultBuyIn, updateDefaultBuyIn } from '@/lib/api';
import { toUserMessage } from '@/lib/errors';
import { formatEuro } from '@/lib/money';

import BuyInInput from './BuyInInput';

/** The buy-in every new game starts with. Doesn't affect games already running. */
export default function DefaultBuyInField() {
  const [buyIn, setBuyIn] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    getDefaultBuyIn()
      .then((value) => {
        if (isCurrent) {
          setBuyIn(value);
        }
      })
      .catch((loadError: unknown) => {
        if (isCurrent) {
          setError(toUserMessage(loadError));
        }
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  function commit(value: number) {
    if (buyIn === null || value === buyIn) {
      return;
    }
    if (!(value >= MIN_BUY_IN && value <= MAX_BUY_IN)) {
      toast.error(
        `The buy-in must be between ${formatEuro(MIN_BUY_IN)} and ${formatEuro(MAX_BUY_IN)}.`,
      );
      return;
    }
    const previous = buyIn;
    setBuyIn(value);
    updateDefaultBuyIn(value).catch((sendError: unknown) => {
      setBuyIn(previous);
      toast.error('Not saved: default buy-in', {
        description: toUserMessage(sendError),
      });
    });
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-chip">
        Could not load the default buy-in. {error}
      </p>
    );
  }
  if (buyIn === null) {
    return (
      <p className="text-sm text-muted-foreground">Loading default buy-in…</p>
    );
  }

  return (
    <Card className="py-4">
      <CardContent className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">Default buy-in</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="default-buy-in" className="text-muted-foreground">
            Buy-in amount
          </Label>
          <BuyInInput id="default-buy-in" value={buyIn} onCommit={commit} />
        </div>
        <p className="text-sm text-muted-foreground">
          Used for every new game. Can still be changed per game in Game
          settings.
        </p>
      </CardContent>
    </Card>
  );
}
