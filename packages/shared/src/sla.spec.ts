import { describe, expect, it } from 'vitest';

import {
  PRIORITY_SLA_HOURS,
  computeSlaDueAt,
  isSlaAtRisk,
  isSlaBreached,
  slaHoursFor,
} from './sla.js';

const base = new Date('2026-01-01T00:00:00.000Z');

describe('slaHoursFor', () => {
  it('uses the priority default when the category has no override', () => {
    expect(slaHoursFor('high', null)).toBe(PRIORITY_SLA_HOURS.high);
    expect(slaHoursFor('urgent', undefined)).toBe(8);
  });

  it('prefers a positive category override', () => {
    expect(slaHoursFor('low', 12)).toBe(12);
  });

  it('ignores zero and negative overrides', () => {
    expect(slaHoursFor('medium', 0)).toBe(48);
    expect(slaHoursFor('medium', -5)).toBe(48);
  });
});

describe('computeSlaDueAt', () => {
  it('adds the priority window to the creation time', () => {
    expect(computeSlaDueAt(base, 'high', null).toISOString()).toBe('2026-01-02T00:00:00.000Z');
  });

  it('adds the category window when set', () => {
    expect(computeSlaDueAt(base, 'low', 3).toISOString()).toBe('2026-01-01T03:00:00.000Z');
  });
});

describe('isSlaBreached', () => {
  const due = new Date('2026-01-01T08:00:00.000Z');

  it('is true for active statuses past the deadline', () => {
    expect(isSlaBreached(due, 'open', new Date('2026-01-01T09:00:00.000Z'))).toBe(true);
    expect(isSlaBreached(due, 'in_progress', new Date('2026-01-01T09:00:00.000Z'))).toBe(true);
  });

  it('is false while the deadline is in the future', () => {
    expect(isSlaBreached(due, 'open', new Date('2026-01-01T07:00:00.000Z'))).toBe(false);
  });

  it('is false for finished tickets and missing deadlines', () => {
    const later = new Date('2026-01-02T00:00:00.000Z');
    expect(isSlaBreached(due, 'resolved', later)).toBe(false);
    expect(isSlaBreached(due, 'closed', later)).toBe(false);
    expect(isSlaBreached(null, 'open', later)).toBe(false);
  });
});

describe('isSlaAtRisk', () => {
  const due = new Date('2026-01-01T08:00:00.000Z');

  it('is true inside the warning window before the deadline', () => {
    expect(isSlaAtRisk(due, 'open', new Date('2026-01-01T05:00:00.000Z'))).toBe(true);
  });

  it('is false far from the deadline and once breached', () => {
    expect(isSlaAtRisk(due, 'open', new Date('2026-01-01T01:00:00.000Z'))).toBe(false);
    expect(isSlaAtRisk(due, 'open', new Date('2026-01-01T09:00:00.000Z'))).toBe(false);
  });

  it('respects a custom warning window', () => {
    expect(isSlaAtRisk(due, 'open', new Date('2026-01-01T01:00:00.000Z'), 8)).toBe(true);
  });
});
