import { describe, it, expect, vi } from 'vitest';

vi.mock('../state/localeState.svelte', () => ({
  localeState: {
    t: (key: string, params?: Record<string, unknown>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
  },
}));

import { formatRelativeTime } from './timeUtils';

describe('formatRelativeTime', () => {
  it('returns empty string for invalid or empty input', () => {
    expect(formatRelativeTime('')).toBe('');
    expect(formatRelativeTime('not-a-date')).toBe('');
  });

  it('formats recent timestamps as justNow', () => {
    expect(formatRelativeTime(Date.now() - 10_000)).toBe('common.time.justNow');
  });

  it('formats minutes, hours, and days', () => {
    expect(formatRelativeTime(Date.now() - 5 * 60_000)).toBe(
      'common.time.minutesAgo:{"count":5}',
    );
    expect(formatRelativeTime(Date.now() - 3 * 3600_000)).toBe(
      'common.time.hoursAgo:{"count":3}',
    );
    expect(formatRelativeTime(Date.now() - 24 * 3600_000)).toBe('common.time.yesterday');
  });
});
