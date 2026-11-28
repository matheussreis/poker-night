import { describe, expect, it } from 'vitest';

import { formatEuro, round2 } from './money';

describe('round2', () => {
  it('rounds to cents', () => {
    expect(round2(73.499_999)).toBe(73.5);
    expect(round2(0.1 + 0.2)).toBe(0.3);
  });
});

describe('formatEuro', () => {
  it('drops decimals for whole euros', () => {
    expect(formatEuro(105)).toBe('€105');
    expect(formatEuro(0)).toBe('€0');
  });

  it('keeps two decimals otherwise', () => {
    expect(formatEuro(73.5)).toBe('€73.50');
  });

  it('uses a real minus sign', () => {
    expect(formatEuro(-30)).toBe('−€30');
    expect(formatEuro(-30, { signed: true })).toBe('−€30');
  });

  it('adds a plus sign only when signed and positive', () => {
    expect(formatEuro(27, { signed: true })).toBe('+€27');
    expect(formatEuro(0, { signed: true })).toBe('€0');
    expect(formatEuro(0.001, { signed: true })).toBe('€0');
  });
});
