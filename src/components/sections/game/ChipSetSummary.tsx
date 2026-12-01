import ChipIcon from '@/components/ChipIcon';
import { formatPoints } from '@/lib/formatters';
import { chipTotal } from '@/lib/game';
import type { ChipDenomination } from '@/types';

interface ChipSetSummaryProps {
  chipDenominations: ChipDenomination[];
}

/** Read-only rows + total. Shared by the live game panel and History. */
export default function ChipSetSummary({
  chipDenominations,
}: ChipSetSummaryProps) {
  // A color left at 0×0 isn't actually in the physical set.
  const activeChips = chipDenominations.filter(
    (chip) => chip.quantity > 0 || chip.value > 0,
  );
  if (activeChips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {activeChips.map((chip) => (
          <div key={chip.id} className="flex items-center gap-3">
            <ChipIcon color={chip.color} />
            <span className="w-16 shrink-0 text-sm font-semibold capitalize">
              {chip.color}
            </span>
            <span className="text-sm text-muted-foreground">
              {chip.quantity} × {formatPoints(chip.value)}
            </span>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        This full set of chips ({formatPoints(chipTotal(activeChips))}) is what
        each buy-in gets you.
      </p>
    </div>
  );
}
