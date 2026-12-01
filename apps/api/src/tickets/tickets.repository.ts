import type { TicketPriority, TicketStatus } from '@prisma/client';

import type { TicketCreateData, TicketDetailView, TicketListView, TicketPatch, TicketView } from './ticket.model.js';

/** Server-side filter for the tickets list endpoint. */
export interface TicketListFilter {
  skip: number;
  take: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  categoryId?: number;
  assigneeId?: number;
  participantId?: number;
  search?: string;
  sortBy: 'createdAt' | 'updatedAt' | 'slaDueAt';
  order: 'asc' | 'desc';
}

/** Raw aggregates consumed by the dashboard service. */
export interface TicketMetricsData {
  total: number;
  byStatus: Map<TicketStatus, number>;
  byPriority: Map<TicketPriority, number>;
  breached: number;
  atRisk: number;
  unassigned: number;
  resolvedLast7Days: number;
  avgResolutionMs: number | null;
}

/**
 * Storage port for tickets. `PrismaTicketsRepository` implements it;
 * unit tests replace it with an in-memory fake.
 */
export abstract class TicketsRepository {
  abstract create(data: TicketCreateData): Promise<TicketView>;
  abstract list(filter: TicketListFilter): Promise<{ items: TicketListView[]; total: number }>;
  abstract findById(id: number): Promise<TicketDetailView | null>;
  abstract update(id: number, patch: TicketPatch): Promise<TicketView>;
  abstract addComment(ticketId: number, authorId: number, body: string): Promise<TicketDetailView | null>;
  abstract metrics(now: Date): Promise<TicketMetricsData>;
  abstract findBreachedUnnotified(now: Date): Promise<TicketView[]>;
  abstract markSlaAlertSent(ticketIds: number[], at: Date): Promise<void>;
}

export const TICKETS_REPOSITORY = 'TICKETS_REPOSITORY';
