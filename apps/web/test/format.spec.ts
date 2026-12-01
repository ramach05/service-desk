import { describe, expect, it } from 'vitest';

import { formatDelta, formatDateTime, relativeDate } from '~/utils/format';

const HOUR = 3_600_000;

describe('format', () => {
  it('returns an em dash for missing dates', () => {
    expect(formatDateTime(null, 'en')).toBe('—');
  });

  it('renders an absolute date-time in the requested locale', () => {
    const iso = new Date('2026-12-01T10:30:00Z').toISOString();
    const formatted = formatDateTime(iso, 'en');
    expect(formatted).toMatch(/2026/);
  });

  it('marks future deltas with a plus and past deltas with a minus', () => {
    const now = Date.UTC(2026, 11, 1, 12);
    expect(formatDelta(new Date(now + 5 * HOUR).toISOString(), now)).toBe('+5h 0m');
    expect(formatDelta(new Date(now - 2 * HOUR).toISOString(), now)).toBe('-2h 0m');
  });

  it('returns null when there is no instant to compare', () => {
    expect(formatDelta(null)).toBeNull();
  });

  it('formats a relative label without throwing', () => {
    const now = Date.now();
    const result = relativeDate(new Date(now - HOUR).toISOString(), 'ru', now);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});
