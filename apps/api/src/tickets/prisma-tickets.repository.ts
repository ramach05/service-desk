import { Injectable } from '@nestjs/common';
import { Prisma, TicketStatus } from '@prisma/client';
import { SLA_WARNING_HOURS } from '@service-desk/shared';

import { PrismaService } from '../prisma/prisma.service.js';
import { MEAN_RESOLUTION_WINDOW_DAYS, RESOLVED_RECENT_WINDOW_DAYS, windowStart } from './metrics-window.js';
import type { TicketCreateData, TicketDetailView, TicketListView, TicketPatch, TicketView } from './ticket.model.js';
import type { TicketListFilter, TicketMetricsData, TicketsRepository } from './tickets.repository.js';

const ACTIVE: TicketStatus[] = [TicketStatus.open, TicketStatus.in_progress];
const HOUR_MS = 3_600_000;

const ticketInclude = { category: true, author: true, assignee: true } as const satisfies Prisma.TicketInclude;
const listInclude = { ...ticketInclude, _count: { select: { comments: true } } } as const;
const detailInclude = {
  ...ticketInclude,
  comments: { include: { author: true }, orderBy: { createdAt: 'asc' as const } },
} as const;

@Injectable()
export class PrismaTicketsRepository implements TicketsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: TicketCreateData): Promise<TicketView> {
    return this.prisma.ticket.create({ data, include: ticketInclude });
  }

  async list(filter: TicketListFilter): Promise<{ items: TicketListView[]; total: number }> {
    const where = buildWhere(filter);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.ticket.findMany({
        where,
        include: listInclude,
        orderBy: [{ [filter.sortBy]: filter.order }, { id: filter.order }],
        skip: filter.skip,
        take: filter.take,
      }),
      this.prisma.ticket.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: number): Promise<TicketDetailView | null> {
    return this.prisma.ticket.findUnique({ where: { id }, include: detailInclude });
  }

  update(id: number, patch: TicketPatch): Promise<TicketView> {
    return this.prisma.ticket.update({ where: { id }, data: patch, include: ticketInclude });
  }

  async addComment(ticketId: number, authorId: number, body: string): Promise<TicketDetailView | null> {
    await this.prisma.comment.create({ data: { ticketId, authorId, body } });
    return this.findById(ticketId);
  }

  async metrics(now: Date): Promise<TicketMetricsData> {
    const [statusGroups, priorityGroups, total, breached, atRisk, unassigned, resolvedLast7Days, avgRows] =
      await Promise.all([
        this.prisma.ticket.groupBy({ by: ['status'], _count: { _all: true } }),
        this.prisma.ticket.groupBy({ by: ['priority'], _count: { _all: true } }),
        this.prisma.ticket.count(),
        this.prisma.ticket.count({ where: { status: { in: ACTIVE }, slaDueAt: { lt: now } } }),
        this.prisma.ticket.count({
          where: { status: { in: ACTIVE }, slaDueAt: { gte: now, lte: new Date(now.getTime() + SLA_WARNING_HOURS * HOUR_MS) } },
        }),
        this.prisma.ticket.count({ where: { status: TicketStatus.open, assigneeId: null } }),
        this.prisma.ticket.count({ where: { resolvedAt: { gte: windowStart(now, RESOLVED_RECENT_WINDOW_DAYS) } } }),
        this.prisma.$queryRaw<{ avg: number | null }[]>`
          SELECT AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) * 1000)::float8 AS avg
          FROM tickets
          WHERE resolved_at IS NOT NULL
            AND resolved_at >= ${windowStart(now, MEAN_RESOLUTION_WINDOW_DAYS)}
        `,
      ]);

    return {
      total,
      byStatus: new Map(statusGroups.map((row) => [row.status, row._count._all])),
      byPriority: new Map(priorityGroups.map((row) => [row.priority, row._count._all])),
      breached,
      atRisk,
      unassigned,
      resolvedLast7Days,
      avgResolutionMs: toNumberOrNull(avgRows[0]?.avg),
    };
  }

  findBreachedUnnotified(now: Date): Promise<TicketView[]> {
    return this.prisma.ticket.findMany({
      where: { status: { in: ACTIVE }, slaDueAt: { lt: now }, slaAlertSentAt: null },
      include: ticketInclude,
      take: 100,
    });
  }

  async markSlaAlertSent(ticketIds: number[], at: Date): Promise<void> {
    await this.prisma.ticket.updateMany({
      where: { id: { in: ticketIds } },
      data: { slaAlertSentAt: at },
    });
  }
}

function buildWhere(filter: TicketListFilter): Prisma.TicketWhereInput {
  const where: Prisma.TicketWhereInput = {};
  if (filter.status) where.status = filter.status;
  if (filter.priority) where.priority = filter.priority;
  if (filter.categoryId !== undefined) where.categoryId = filter.categoryId;
  if (filter.assigneeId !== undefined) where.assigneeId = filter.assigneeId;

  const and: Prisma.TicketWhereInput[] = [];
  if (filter.participantId !== undefined) {
    and.push({ OR: [{ authorId: filter.participantId }, { assigneeId: filter.participantId }] });
  }
  if (filter.search) {
    and.push({
      OR: [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ],
    });
  }
  if (and.length > 0) where.AND = and;
  return where;
}

function toNumberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'string' ? Number.parseFloat(value) : value;
  return Number.isFinite(parsed) ? parsed : null;
}
