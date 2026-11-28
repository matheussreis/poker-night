import { ChevronDown } from 'lucide-react';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/Collapsible';
import { formatDate } from '@/lib/formatters';
import { formatEuro } from '@/lib/money';
import type { Night } from '@/types';

import NightResultsTable from './NightResultsTable';
import { describeNight } from './NightSummary';

interface NightsListProps {
  nights: Night[];
}

export default function NightsList({ nights }: NightsListProps) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-base font-bold">Nights</h3>
      <div className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border bg-card">
        {nights.map((night) => (
          <Collapsible key={night.id}>
            <CollapsibleTrigger className="group flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50">
              <div className="min-w-0">
                <div className="font-display text-[1.05rem] font-bold [font-stretch:90%]">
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
            <CollapsibleContent className="px-4 pb-4">
              <NightResultsTable results={night.results} />
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>
    </div>
  );
}
