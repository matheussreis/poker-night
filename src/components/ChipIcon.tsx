import { CHIP_COLOR_HEX } from '@/constants';
import type { ChipColor } from '@/types';

interface ChipIconProps {
  color: ChipColor;
  className?: string;
}

/** A single poker-chip shape, recolored per the fixed palette. */
export default function ChipIcon({ color, className }: ChipIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      width="1.5em"
      height="1.5em"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="11"
        fill={CHIP_COLOR_HEX[color]}
        stroke="currentColor"
        strokeOpacity="0.25"
      />
      <circle
        cx="12"
        cy="12"
        r="7.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeDasharray="3 4"
      />
    </svg>
  );
}
