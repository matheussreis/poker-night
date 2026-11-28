import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { MAX_UNITS, MIN_UNITS } from '@/constants';
import { useLiveGame } from '@/hooks/use-live-game';
import { clampUnits } from '@/lib/game';
import { formatEuro } from '@/lib/money';
import type { Player } from '@/types';

interface SellChipsFormProps {
  seller: Player;
  buyers: Player[];
  buyIn: number;
  onDone: () => void;
}

export default function SellChipsForm({
  seller,
  buyers,
  buyIn,
  onDone,
}: SellChipsFormProps) {
  const { sell } = useLiveGame();
  const [units, setUnits] = useState(1);
  const [buyerId, setBuyerId] = useState('');
  const buyerFieldId = `sell-to-${seller.id}`;

  function handleRecord() {
    if (!buyerId) {
      return;
    }
    sell({ sellerId: seller.id, buyerId, units });
    onDone();
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-md bg-chip-soft p-3">
      <p className="text-sm">
        {seller.name} sells chips worth buy-ins. The buyer pays {seller.name}{' '}
        directly; the pot does not change.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-muted-foreground">
            Buy-ins of chips
          </span>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-md border bg-card">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={units <= MIN_UNITS}
                onClick={() => setUnits((value) => clampUnits(value - 1))}
              >
                <Minus aria-hidden="true" />
                <span className="sr-only">Fewer</span>
              </Button>
              <output className="min-w-[2ch] text-center font-bold">
                {units}
              </output>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={units >= MAX_UNITS}
                onClick={() => setUnits((value) => clampUnits(value + 1))}
              >
                <Plus aria-hidden="true" />
                <span className="sr-only">More</span>
              </Button>
            </div>
            <span className="font-semibold">= {formatEuro(units * buyIn)}</span>
          </div>
        </div>
        <div className="flex min-w-40 flex-1 flex-col gap-1">
          <Label
            htmlFor={buyerFieldId}
            className="text-xs text-muted-foreground"
          >
            Sold to
          </Label>
          <Select value={buyerId} onValueChange={setBuyerId}>
            <SelectTrigger id={buyerFieldId} className="w-full bg-card">
              <SelectValue placeholder="Choose buyer" />
            </SelectTrigger>
            <SelectContent>
              {buyers.map((buyer) => (
                <SelectItem key={buyer.id} value={buyer.id}>
                  {buyer.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="button" disabled={!buyerId} onClick={handleRecord}>
          Record sale
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
