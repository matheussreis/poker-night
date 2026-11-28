import { useState } from 'react';

import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/ToggleGroup';
import { BUY_IN_PRESETS, MAX_BUY_IN, MIN_BUY_IN } from '@/constants';
import { useLiveGame } from '@/hooks/use-live-game';
import { formatEuro } from '@/lib/money';

interface BuyInFieldProps {
  buyIn: number;
}

export default function BuyInField({ buyIn }: BuyInFieldProps) {
  const { setBuyIn } = useLiveGame();
  // Local draft so typing "2" on the way to "25" doesn't save €2.
  const [draft, setDraft] = useState<string | null>(null);

  function commitDraft() {
    if (draft === null) {
      return;
    }
    const value = Number(draft.replace(',', '.'));
    setDraft(null);
    if (Number.isFinite(value) && value > 0) {
      setBuyIn(value);
    }
  }

  return (
    <Card className="py-4">
      <CardContent className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">Settings</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="buy-in" className="text-muted-foreground">
            Buy-in amount
          </Label>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-xl font-bold">€</span>
              <Input
                id="buy-in"
                type="number"
                inputMode="decimal"
                min={MIN_BUY_IN}
                max={MAX_BUY_IN}
                step={1}
                className="w-28 text-lg font-semibold"
                value={draft ?? String(buyIn)}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commitDraft}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    commitDraft();
                  }
                }}
              />
            </div>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              aria-label="Buy-in presets"
              value={String(buyIn)}
              onValueChange={(value) => {
                if (value) {
                  setBuyIn(Number(value));
                }
              }}
            >
              {BUY_IN_PRESETS.map((preset) => (
                <ToggleGroupItem
                  key={preset}
                  value={String(preset)}
                  className="px-3"
                >
                  {formatEuro(preset)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Every buy-in, rebuy and chip sale is worth this amount. Changing it
          recalculates the whole night.
        </p>
      </CardContent>
    </Card>
  );
}
