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
