import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Card, CardContent } from '@/components/ui/Card';
import { getChipDefaults, updateChipDefault } from '@/lib/api';
import { toUserMessage } from '@/lib/errors';
import { formatPoints } from '@/lib/formatters';
import { round2 } from '@/lib/money';
import type { ChipDenomination } from '@/types';

import ChipDenominationRow from './ChipDenominationRow';

/** The global chip set every new game is seeded from. */
export default function ChipDefaultsEditor() {
  const [chips, setChips] = useState<ChipDenomination[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    getChipDefaults()
      .then((defaults) => {
        if (isCurrent) {
          setChips(defaults);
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

  function commit(
    chip: ChipDenomination,
    changes: Pick<ChipDenomination, 'quantity' | 'value'>,
  ) {
    setChips(
      (current) =>
        current?.map((candidate) =>
          candidate.id === chip.id ? { ...chip, ...changes } : candidate,
        ) ?? current,
    );
    updateChipDefault(chip.id, changes).catch((sendError: unknown) => {
      setChips(
        (current) =>
          current?.map((candidate) =>
            candidate.id === chip.id ? chip : candidate,
          ) ?? current,
      );
      toast.error(`Not saved: ${chip.color} chips`, {
        description: toUserMessage(sendError),
      });
    });
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-chip">
        Could not load the chip defaults. {error}
      </p>
    );
  }
  if (!chips) {
    return (
      <p className="text-sm text-muted-foreground">Loading chip defaults…</p>
    );
  }

  const total = round2(
    chips.reduce((sum, chip) => sum + chip.quantity * chip.value, 0),
  );

  return (
    <Card className="py-4">
      <CardContent className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">Default chip set</h2>
        <div className="flex flex-col gap-2">
          {chips.map((chip) => (
            <ChipDenominationRow
              key={chip.id}
              chip={chip}
              onCommit={(changes) => commit(chip, changes)}
            />
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Total value: {formatPoints(total)}. Every new game starts with this
          set.
        </p>
      </CardContent>
    </Card>
  );
}
