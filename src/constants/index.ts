export const DEFAULT_BUY_IN = 15;
export const BUY_IN_PRESETS = [15, 25] as const;
export const SPLIT_PRESETS = [50, 60, 70] as const;
export const MIN_UNITS = 1;
export const MAX_UNITS = 20;
export const MIN_BUY_IN = 1;
export const MAX_BUY_IN = 1000;
export const MAX_NAME_LENGTH = 40;
export const THEME_STORAGE_KEY = 'poker-night-theme-v1';

export const CHIP_COLORS = ['black', 'green', 'red', 'white', 'blue'] as const;
export const CHIP_COLOR_HEX: Record<(typeof CHIP_COLORS)[number], string> = {
  black: '#1a1a1a',
  green: '#15803d',
  red: '#dc2626',
  white: '#f5f5f4',
  blue: '#2563eb',
};
