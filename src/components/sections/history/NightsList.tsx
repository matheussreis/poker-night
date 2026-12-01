import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

import ChipSetSummary from '@/components/sections/game/ChipSetSummary';
import { Button } from '@/components/ui/Button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/Collapsible';
import { formatDate } from '@/lib/formatters';
import { hasActiveChips } from '@/lib/game';
import { formatEuro } from '@/lib/money';
import type { Night } from '@/types';

import NightResultsTable from './NightResultsTable';
import { describeNight } from './NightSummary';

const PAGE_SIZE = 10;

const SUBSECTION_LABEL_CLASSES =
  'text-xs font-semibold tracking-[0.07em] text-muted-foreground uppercase';

interface NightsListProps {
  nights: Night[];
}

export default function NightsList({ nights }: NightsListProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visibleNights = nights.slice(0, visibleCount);
  const remaining = nights.length - visibleNights.length;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-base font-bold">Nights</h3>
      <div className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border bg-card">
        {visibleNights.map((night) => (
          <Collapsible key={night.id}>
            <CollapsibleTrigger className="group flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50">
              <div className="min-w-0">
                <div className="font-display text-[1.05rem] font-bold font-stretch-90%">
                  {formatDate(night.startedAt)}
                </div>
                <div className="text-sm text-muted-foreground">
                  {describeNight(night)}
                </div>
              </div>
              <div className="flex flex-none items-center gap-1.5">
                <span className="font-display font-bold">
                  {formatEuro(night.pot)}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
                />
                <span className="sr-only">Show results</span>
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="flex flex-col gap-4 px-4 pb-4">
              <div className="flex flex-col gap-2">
                <h4 className={SUBSECTION_LABEL_CLASSES}>Results</h4>
                <NightResultsTable results={night.results} />
              </div>
              {hasActiveChips(night.chipDenominations) && (
                <div className="flex flex-col gap-2">
                  <h4 className={SUBSECTION_LABEL_CLASSES}>Chips</h4>
                  <div className="rounded-lg border bg-card p-3">
                    <ChipSetSummary
                      chipDenominations={night.chipDenominations}
                    />
                  </div>
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>
      {remaining > 0 && (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
        >
          Show {Math.min(remaining, PAGE_SIZE)} more nights
        </Button>
      )}
    </div>
  );
}
