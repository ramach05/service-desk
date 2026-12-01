import { Inject, Injectable } from '@nestjs/common';
import { TicketPriority, TicketStatus } from '@prisma/client';

import { TICKETS_REPOSITORY, type TicketsRepository } from '../tickets/tickets.repository.js';
import { DashboardResponseDto } from './dto/dashboard-response.dto.js';

@Injectable()
export class MetricsService {
  constructor(@Inject(TICKETS_REPOSITORY) private readonly tickets: TicketsRepository) {}

  async dashboard(now: Date = new Date()): Promise<DashboardResponseDto> {
    const data = await this.tickets.metrics(now);
    const dto = new DashboardResponseDto();
    dto.total = data.total;
    dto.byStatus = fillCounts(data.byStatus, TicketStatus.open, TicketStatus.in_progress, TicketStatus.resolved, TicketStatus.closed);
    dto.byPriority = fillCounts(
      data.byPriority,
      TicketPriority.low,
      TicketPriority.medium,
      TicketPriority.high,
      TicketPriority.urgent,
    );
    dto.breached = data.breached;
    dto.atRisk = data.atRisk;
    dto.resolvedLast7Days = data.resolvedLast7Days;
    dto.avgResolutionHours = data.avgResolutionMs === null ? null : round1(data.avgResolutionMs / 3_600_000);
    dto.unassigned = data.unassigned;
    return dto;
  }
}

function fillCounts<T extends string>(counts: Map<T, number>, ...keys: T[]): Record<T, number> {
  return Object.fromEntries(keys.map((key) => [key, counts.get(key) ?? 0])) as Record<T, number>;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
