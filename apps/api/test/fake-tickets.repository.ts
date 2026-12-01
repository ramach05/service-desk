import { Role, TicketStatus } from '@prisma/client';

import type { TicketCreateData, TicketDetailView, TicketListView, TicketPatch, TicketView } from '../src/tickets/ticket.model.js';
import type { TicketListFilter, TicketMetricsData } from '../src/tickets/tickets.repository.js';
import { TicketsRepository } from '../src/tickets/tickets.repository.js';
import { userFixture } from './fake-users.repository.js';
import type { FakeUsersRepository } from './fake-users.repository.js';

interface StoredTicket extends TicketView {
  comments: TicketDetailView['comments'];
}

function active(ticket: TicketView, now: Date): boolean {
  return (
    (ticket.status === TicketStatus.open || ticket.status === TicketStatus.in_progress) &&
    ticket.slaDueAt !== null &&
    now.getTime() > ticket.slaDueAt.getTime()
  );
}

export class FakeTicketsRepository extends TicketsRepository {
  readonly tickets: StoredTicket[] = [];
  metricsData: TicketMetricsData = {
    total: 0,
    byStatus: new Map(),
    byPriority: new Map(),
    breached: 0,
    atRisk: 0,
    unassigned: 0,
    resolvedLast7Days: 0,
    avgResolutionMs: null,
  };

  private ticketSeq = 1;
  private commentSeq = 1;

  constructor(private readonly users?: FakeUsersRepository) {
    super();
  }

  private add(ticket: StoredTicket): StoredTicket {
    this.tickets.push(ticket);
    return ticket;
  }

  seedTicket(partial: Partial<TicketView> & { id: number }): StoredTicket {
    return this.add({
      title: `Ticket ${partial.id}`,
      description: `Description of ticket ${partial.id}`,
      status: TicketStatus.open,
      priority: 'medium',
      categoryId: null,
      category: null,
      authorId: 1,
      author: userFixture({ id: 1 }),
      assigneeId: null,
      assignee: null,
      slaDueAt: null,
      slaAlertSentAt: null,
      resolvedAt: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      comments: [],
      ...partial,
    });
  }

  override async create(data: TicketCreateData): Promise<TicketView> {
    const ticket = this.seedTicket({
      id: this.ticketSeq++,
      title: data.title,
      description: data.description,
      priority: data.priority,
      categoryId: data.categoryId,
      authorId: data.authorId,
      author: userFixture({ id: data.authorId }),
      slaDueAt: data.slaDueAt,
      createdAt: data.createdAt,
      updatedAt: data.createdAt,
    });
    return ticket;
  }

  override async list(filter: TicketListFilter): Promise<{ items: TicketListView[]; total: number }> {
    let rows = [...this.tickets];
    if (filter.status) rows = rows.filter((t) => t.status === filter.status);
    if (filter.priority) rows = rows.filter((t) => t.priority === filter.priority);
    if (filter.categoryId !== undefined) rows = rows.filter((t) => t.categoryId === filter.categoryId);
    if (filter.assigneeId !== undefined) rows = rows.filter((t) => t.assigneeId === filter.assigneeId);
    if (filter.participantId !== undefined) {
      rows = rows.filter((t) => t.authorId === filter.participantId || t.assigneeId === filter.participantId);
    }
    if (filter.search) {
      const needle = filter.search.toLowerCase();
      rows = rows.filter((t) => `${t.title} ${t.description}`.toLowerCase().includes(needle));
    }
    const epoch = new Date(0).getTime();
    rows.sort((a, b) => (a[filter.sortBy]?.getTime() ?? epoch) - (b[filter.sortBy]?.getTime() ?? epoch));
    if (filter.order === 'desc') rows.reverse();
    const items = rows.slice(filter.skip, filter.skip + filter.take).map((t) => ({ ...t, _count: { comments: t.comments.length } }));
    return { items, total: rows.length };
  }

  override async findById(id: number): Promise<TicketDetailView | null> {
    return this.tickets.find((t) => t.id === id) ?? null;
  }

  override async update(id: number, patch: TicketPatch): Promise<TicketView> {
    const ticket = this.tickets.find((t) => t.id === id);
    if (!ticket) throw new Error(`Ticket ${id} not found`);
    Object.assign(ticket, patch, { updatedAt: new Date() });
    if (patch.assigneeId !== undefined) {
      ticket.assignee = patch.assigneeId === null ? null : (this.users?.rows.get(patch.assigneeId) ?? null);
    }
    return ticket;
  }

  override async addComment(ticketId: number, authorId: number, body: string): Promise<TicketDetailView | null> {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) return null;
    ticket.comments.push({
      id: this.commentSeq++,
      body,
      ticketId,
      authorId,
      createdAt: new Date(),
      author: userFixture({ id: authorId, role: Role.agent }),
    });
    return ticket;
  }

  override async metrics(): Promise<TicketMetricsData> {
    return this.metricsData;
  }

  override async findBreachedUnnotified(now: Date): Promise<TicketView[]> {
    return this.tickets.filter((t) => t.slaAlertSentAt === null && active(t, now));
  }

  override async markSlaAlertSent(ticketIds: number[], at: Date): Promise<void> {
    for (const ticket of this.tickets) {
      if (ticketIds.includes(ticket.id)) ticket.slaAlertSentAt = at;
    }
  }
}
