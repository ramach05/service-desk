import { TicketPriority, TicketStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import { MetricsService } from '../src/metrics/metrics.service.js';
import { FakeTicketsRepository } from './fake-tickets.repository.js';

describe('MetricsService', () => {
  it('fills missing groups with zeros and rounds the average', async () => {
    const repo = new FakeTicketsRepository();
    repo.metricsData = {
      total: 10,
      byStatus: new Map([[TicketStatus.open, 6]]),
      byPriority: new Map([[TicketPriority.urgent, 2]]),
      breached: 3,
      atRisk: 1,
      unassigned: 4,
      resolvedLast7Days: 5,
      avgResolutionMs: 11 * 3_600_000 + 1_800_000,
    };

    const dashboard = await new MetricsService(repo).dashboard();

    expect(dashboard.byStatus).toEqual({ open: 6, in_progress: 0, resolved: 0, closed: 0 });
    expect(dashboard.byPriority).toEqual({ low: 0, medium: 0, high: 0, urgent: 2 });
    expect(dashboard.avgResolutionHours).toBe(11.5);
    expect(dashboard).toMatchObject({ total: 10, breached: 3, atRisk: 1, unassigned: 4, resolvedLast7Days: 5 });
  });

  it('reports a null average when nothing resolved in the window', async () => {
    const repo = new FakeTicketsRepository();
    const dashboard = await new MetricsService(repo).dashboard();
    expect(dashboard.avgResolutionHours).toBeNull();
    expect(dashboard.byStatus.open).toBe(0);
  });
});
