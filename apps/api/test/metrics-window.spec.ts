import { describe, expect, it } from 'vitest';

import {
  MEAN_RESOLUTION_WINDOW_DAYS,
  RESOLVED_RECENT_WINDOW_DAYS,
  windowStart,
} from '../src/tickets/metrics-window.js';

const DAY_MS = 86_400_000;
const NOW = new Date('2026-01-15T12:00:00.000Z');

describe('metrics window', () => {
  it('defaults to a 7-day recent window and a 30-day mean-resolution window', () => {
    expect(RESOLVED_RECENT_WINDOW_DAYS).toBe(7);
    expect(MEAN_RESOLUTION_WINDOW_DAYS).toBe(30);
  });

  it('returns the inclusive lower bound of a trailing window', () => {
    expect(windowStart(NOW, MEAN_RESOLUTION_WINDOW_DAYS).getTime()).toBe(NOW.getTime() - 30 * DAY_MS);
    expect(windowStart(NOW, RESOLVED_RECENT_WINDOW_DAYS).getTime()).toBe(NOW.getTime() - 7 * DAY_MS);
  });

  it('keeps the mean-resolution window wider than the recent window so sparse resolutions still register', () => {
    const mttrStart = windowStart(NOW, MEAN_RESOLUTION_WINDOW_DAYS);
    const recentStart = windowStart(NOW, RESOLVED_RECENT_WINDOW_DAYS);
    expect(mttrStart.getTime()).toBeLessThan(recentStart.getTime());
  });
});
