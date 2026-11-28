import type { Place } from '@/types';

const LABELS: Record<Place, string> = { 1: '1st', 2: '2nd' };

interface PlaceBadgeProps {
  place: Place | null;
}

export default function PlaceBadge({ place }: PlaceBadgeProps) {
  if (!place) {
    return null;
  }
  return (
    <span className="ml-1.5 text-[0.7rem] font-bold text-gold">
      {LABELS[place]}
    </span>
  );
}
