import { useState } from 'react';

import { Input } from '@/components/ui/Input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/ToggleGroup';
import { BUY_IN_PRESETS, MAX_BUY_IN, MIN_BUY_IN } from '@/constants';
import { formatEuro } from '@/lib/money';

interface BuyInInputProps {
  id: string;
  value: number;
  onCommit: (value: number) => void;
}

/** € amount input + preset toggles. Shared by the in-game and global default buy-in fields. */
export default function BuyInInput({ id, value, onCommit }: BuyInInputProps) {
  // Local draft so typing "2" on the way to "25" doesn't save €2.
  const [draft, setDraft] = useState<string | null>(null);

  function commitDraft() {
    if (draft === null) {
      return;
    }
    const next = Number(draft.replace(',', '.'));
    setDraft(null);
    if (Number.isFinite(next) && next > 0) {
      onCommit(next);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1.5">
        <span className="font-display text-xl font-bold">€</span>
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min={MIN_BUY_IN}
          max={MAX_BUY_IN}
          step={1}
          className="w-28 text-lg font-semibold"
          value={draft ?? String(value)}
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
        value={String(value)}
        onValueChange={(next) => {
          if (next) {
            onCommit(Number(next));
          }
        }}
      >
        {BUY_IN_PRESETS.map((preset) => (
          <ToggleGroupItem key={preset} value={String(preset)} className="px-3">
            {formatEuro(preset)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
