import { useState } from 'react';

import ChipIcon from '@/components/ChipIcon';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import type { ChipDenomination } from '@/types';

interface ChipDenominationRowProps {
  chip: ChipDenomination;
  onCommit: (changes: Pick<ChipDenomination, 'quantity' | 'value'>) => void;
}

/** One color's row: quantity × value per chip. Shared by the in-game and global default editors. */
export default function ChipDenominationRow({
  chip,
  onCommit,
}: ChipDenominationRowProps) {
  // Local draft so typing "5" on the way to "50" doesn't save a half-finished value.
  const [draft, setDraft] = useState<{
    quantity: string;
    value: string;
  } | null>(null);

  function commit() {
    if (!draft) {
      return;
    }
    const quantity = Number(draft.quantity);
    const value = Number(draft.value.replace(',', '.'));
    setDraft(null);
    if (
      Number.isFinite(quantity) &&
      quantity >= 0 &&
      Number.isFinite(value) &&
      value >= 0
    ) {
      onCommit({ quantity: Math.round(quantity), value });
    }
  }

  return (
    <div className="flex items-center gap-3">
      <ChipIcon color={chip.color} />
      <span className="w-16 shrink-0 text-sm font-semibold capitalize">
        {chip.color}
      </span>
      <div className="flex items-center gap-1.5">
        <Label htmlFor={`chip-qty-${chip.id}`} className="sr-only">
          Quantity
        </Label>
        <Input
          id={`chip-qty-${chip.id}`}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          className="w-20"
          value={draft?.quantity ?? String(chip.quantity)}
          onChange={(event) =>
            setDraft({
              quantity: event.target.value,
              value: draft?.value ?? String(chip.value),
            })
          }
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              commit();
            }
          }}
        />
        <span className="text-sm text-muted-foreground">×</span>
        <Label htmlFor={`chip-value-${chip.id}`} className="sr-only">
          Points per chip
        </Label>
        <Input
          id={`chip-value-${chip.id}`}
          type="number"
          inputMode="decimal"
          min={0}
          step={1}
          className="w-24"
          value={draft?.value ?? String(chip.value)}
          onChange={(event) =>
            setDraft({
              quantity: draft?.quantity ?? String(chip.quantity),
              value: event.target.value,
            })
          }
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              commit();
            }
          }}
        />
        <span className="text-sm text-muted-foreground">pts</span>
      </div>
    </div>
  );
}
