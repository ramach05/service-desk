import { describe, expect, it } from 'vitest';

import { durationToSeconds } from './duration.js';

describe('durationToSeconds', () => {
  it('converts supported units', () => {
    expect(durationToSeconds('30s')).toBe(30);
    expect(durationToSeconds('15m')).toBe(900);
    expect(durationToSeconds('12h')).toBe(43200);
    expect(durationToSeconds('7d')).toBe(604800);
  });

  it('rejects malformed durations', () => {
    expect(() => durationToSeconds('7')).toThrow();
    expect(() => durationToSeconds('7w')).toThrow();
    expect(() => durationToSeconds('')).toThrow();
  });
});
