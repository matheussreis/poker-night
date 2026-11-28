/** Values within half a cent of zero count as zero. */
export const MONEY_EPSILON = 0.004;

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function isPositive(value: number): boolean {
  return value > MONEY_EPSILON;
}

export function isNegative(value: number): boolean {
  return value < -MONEY_EPSILON;
}

interface FormatEuroOptions {
  signed?: boolean;
}

/** `€15`, `€73.50`, `−€30`; with `signed`, also `+€27`. Matches docs/index.html. */
export function formatEuro(
  value: number,
  { signed = false }: FormatEuroOptions = {},
): string {
  const absolute = Math.abs(round2(value));
  const digits = Number.isInteger(absolute)
    ? String(absolute)
    : absolute.toFixed(2);
  if (isNegative(value)) {
    return `−€${digits}`;
  }
  if (signed && isPositive(value)) {
    return `+€${digits}`;
  }
  return `€${digits}`;
}
