import { Card, CardContent } from '@/components/ui/Card';
import { Label } from '@/components/ui/Label';
import { useLiveGame } from '@/hooks/use-live-game';

import BuyInInput from './BuyInInput';

interface BuyInFieldProps {
  buyIn: number;
}

export default function BuyInField({ buyIn }: BuyInFieldProps) {
  const { setBuyIn } = useLiveGame();

  return (
    <Card className="py-4">
      <CardContent className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">Settings</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="buy-in" className="text-muted-foreground">
            Buy-in amount
          </Label>
          <BuyInInput id="buy-in" value={buyIn} onCommit={setBuyIn} />
        </div>
        <p className="text-sm text-muted-foreground">
          Every buy-in, rebuy and chip sale is worth this amount. Changing it
          recalculates the whole night.
        </p>
      </CardContent>
    </Card>
  );
}
