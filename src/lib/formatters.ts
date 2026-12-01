const POINTS_FORMATTER = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
});

const TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
});

const DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatTime(timestamp: number): string {
  return TIME_FORMATTER.format(timestamp);
}

export function formatDate(timestamp: number): string {
  return DATE_FORMATTER.format(timestamp);
}

/** `1 buy-in`, `3 buy-ins`. */
export function pluralize(count: number, singular: string): string {
  return `${count} ${singular}${count === 1 ? '' : 's'}`;
}

/** Chip face values are points, not money — `500 pts`, `4,450 pts`. */
export function formatPoints(value: number): string {
  return `${POINTS_FORMATTER.format(value)} pts`;
}
