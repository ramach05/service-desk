import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Category } from '@prisma/client';
import { Role, TicketStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '../src/auth/auth-types.js';
import { CategoriesService } from '../src/categories/categories.service.js';
import { CategoriesRepository } from '../src/categories/categories.repository.js';
import { TicketsGateway } from '../src/realtime/tickets.gateway.js';
import type { NotificationsProducer } from '../src/queues/notifications.producer.js';
import { TicketsService } from '../src/tickets/tickets.service.js';
import { UsersService } from '../src/users/users.service.js';
import { FakeTicketsRepository } from './fake-tickets.repository.js';
import { FakeUsersRepository, userFixture } from './fake-users.repository.js';

class FakeCategoriesRepository extends CategoriesRepository {
  readonly rows = new Map<number, Category>();
  private seq = 1;

  constructor() {
    super();
    for (const [name, slaHours] of [
      ['Network', 8],
      ['Hardware', 48],
    ] as const) {
      const id = this.seq++;
      this.rows.set(id, { id, name, slaHours, created_by: null });
    }
  }

  override async list(): Promise<Category[]> {
    return [...this.rows.values()];
  }
  override async findById(id: number): Promise<Category | null> {
    return this.rows.get(id) ?? null;
  }
  override async findByName(name: string): Promise<Category | null> {
    return [...this.rows.values()].find((c) => c.name === name) ?? null;
  }
  override async create(name: string, slaHours: number, createdBy: number): Promise<Category> {
    const row: Category = { id: this.seq++, name, slaHours, created_by: createdBy };
    this.rows.set(row.id, row);
    return row;
  }
  override async update(id: number, name: string, slaHours: number): Promise<Category | null> {
    const row = this.rows.get(id);
    if (!row) return null;
    Object.assign(row, { name, slaHours });
    return row;
  }
  override async delete(id: number): Promise<boolean> {
    return this.rows.delete(id);
  }
}

const requester: AuthUser = { id: 10, email: 'eve@example.com', name: 'Eve', role: Role.requester };
const agent: AuthUser = { id: 20, email: 'bob@servicedesk.local', name: 'Bob', role: Role.agent };
const otherAgent: AuthUser = { id: 21, email: 'nina@servicedesk.local', name: 'Nina', role: Role.agent };
const admin: AuthUser = { id: 1, email: 'admin@servicedesk.local', name: 'Alex', role: Role.admin };

const NETWORK_ID = 1;

const listQuery = { page: 1, pageSize: 20, sortBy: 'createdAt' as const, order: 'desc' as const };

describe('TicketsService', () => {
  let tickets: FakeTicketsRepository;
  let gateway: TicketsGateway;
  let notifications: { notify: ReturnType<typeof vi.fn> };
  let service: TicketsService;

  beforeEach(() => {
    const users = new FakeUsersRepository(
      userFixture({ id: requester.id, email: requester.email, role: Role.requester }),
      userFixture({ id: agent.id, email: agent.email, name: 'Bob', role: Role.agent }),
      userFixture({ id: otherAgent.id, email: otherAgent.email, name: 'Nina', role: Role.agent }),
      userFixture({ id: admin.id, email: admin.email, role: Role.admin }),
    );
    tickets = new FakeTicketsRepository(users);
    gateway = new TicketsGateway(new JwtService({ secret: 'test' }));
    notifications = { notify: vi.fn().mockResolvedValue(undefined) };
    service = new TicketsService(
      tickets,
      new CategoriesService(new FakeCategoriesRepository()),
      new UsersService(users),
      gateway,
      notifications as unknown as NotificationsProducer,
    );
  });

  describe('create', () => {
    it('applies the category SLA override and announces the ticket', async () => {
      const created = new Date('2026-01-05T10:00:00.000Z');
      const announced = vi.spyOn(gateway, 'ticketCreated');
      vi.useFakeTimers();
      vi.setSystemTime(created);

      const ticket = await service.create(requester, {
        title: 'VPN keeps dropping',
        description: 'The office VPN disconnects every ten minutes.',
        priority: 'high',
        categoryId: NETWORK_ID,
      });

      vi.useRealTimers();
      expect(ticket.slaDueAt).toBe('2026-01-05T18:00:00.000Z');
      expect(ticket.slaBreached).toBe(false);
      expect(ticket.author.id).toBe(requester.id);
      expect(announced).toHaveBeenCalledTimes(1);
      expect(notifications.notify).toHaveBeenCalledWith(expect.objectContaining({ kind: 'ticket.created' }));
    });

    it('rejects an unknown category', async () => {
      await expect(
        service.create(requester, {
          title: 'Ghost category',
          description: 'Uses a category id that does not exist.',
          priority: 'low',
          categoryId: 999,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('list', () => {
    beforeEach(() => {
      tickets.seedTicket({ id: 1, authorId: requester.id });
      tickets.seedTicket({ id: 2, authorId: agent.id, title: 'Agent own ticket' });
      tickets.seedTicket({ id: 3, authorId: admin.id, title: 'Admin own ticket', status: TicketStatus.resolved });
    });

    it('scopes requesters to their own tickets', async () => {
      const page = await service.list(requester, listQuery);
      expect(page.items.map((t) => t.id)).toEqual([1]);
      expect(page.total).toBe(1);
    });

    it('shows staff everything and honours the mine flag', async () => {
      const all = await service.list(admin, listQuery);
      expect(all.total).toBe(3);

      const mine = await service.list(agent, { ...listQuery, mine: true });
      expect(mine.items.map((t) => t.id)).toEqual([2]);
    });

    it('filters by status and paginates', async () => {
      const page = await service.list(admin, { ...listQuery, pageSize: 2, page: 2 });
      expect(page.items).toHaveLength(1);
      expect(page.total).toBe(3);

      const resolved = await service.list(admin, { ...listQuery, status: TicketStatus.resolved });
      expect(resolved.items.map((t) => t.id)).toEqual([3]);
    });
  });

  describe('getDetail', () => {
    it('hides foreign tickets from requesters', async () => {
      tickets.seedTicket({ id: 5, authorId: admin.id });
      await expect(service.getDetail(requester, 5)).rejects.toThrow(ForbiddenException);
    });

    it('returns the ticket with comments for its author', async () => {
      tickets.seedTicket({ id: 6, authorId: requester.id });
      const detail = await service.getDetail(requester, 6);
      expect(detail.comments).toEqual([]);
      expect(detail.id).toBe(6);
    });

    it('404s for unknown ids', async () => {
      await expect(service.getDetail(admin, 404)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('walks the lifecycle for staff', async () => {
      tickets.seedTicket({ id: 1, authorId: requester.id });
      const inProgress = await service.update(agent, 1, { status: TicketStatus.in_progress });
      expect(inProgress.status).toBe(TicketStatus.in_progress);

      const resolved = await service.update(agent, 1, { status: TicketStatus.resolved });
      expect(resolved.status).toBe(TicketStatus.resolved);
      expect(resolved.resolvedAt).not.toBeNull();
    });

    it('rejects transitions outside the matrix', async () => {
      tickets.seedTicket({ id: 1, authorId: requester.id });
      await expect(service.update(agent, 1, { status: TicketStatus.resolved })).rejects.toThrow(ForbiddenException);
    });

    it('lets requesters close only their own resolved ticket', async () => {
      tickets.seedTicket({ id: 1, authorId: requester.id, status: TicketStatus.resolved });
      tickets.seedTicket({ id: 2, authorId: agent.id, status: TicketStatus.resolved });

      const closed = await service.update(requester, 1, { status: TicketStatus.closed });
      expect(closed.status).toBe(TicketStatus.closed);

      await expect(service.update(requester, 2, { status: TicketStatus.closed })).rejects.toThrow(ForbiddenException);
      await expect(service.update(requester, 1, { status: TicketStatus.in_progress })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('reopens a closed ticket for admins and clears resolvedAt', async () => {
      tickets.seedTicket({ id: 1, authorId: requester.id, status: TicketStatus.closed, resolvedAt: new Date('2026-01-02T00:00:00.000Z') });
      const reopened = await service.update(admin, 1, { status: TicketStatus.open });
      expect(reopened.status).toBe(TicketStatus.open);
      expect(reopened.resolvedAt).toBeNull();
    });

    it('recomputes the SLA when staff change the priority', async () => {
      const createdAt = new Date('2026-01-05T10:00:00.000Z');
      tickets.seedTicket({
        id: 1,
        authorId: requester.id,
        priority: 'medium',
        createdAt,
        slaDueAt: new Date(createdAt.getTime() + 48 * 3_600_000),
      });

      const updated = await service.update(admin, 1, { priority: 'urgent' });
      expect(new Date(updated.slaDueAt!).getTime()).toBe(createdAt.getTime() + 8 * 3_600_000);
    });

    it('restricts priority and content edits', async () => {
      tickets.seedTicket({ id: 1, authorId: requester.id });
      await expect(service.update(requester, 1, { priority: 'urgent' })).rejects.toThrow(ForbiddenException);

      tickets.seedTicket({ id: 2, authorId: requester.id });
      await expect(service.update(agent, 2, { title: 'Renamed by an agent' })).rejects.toThrow(ForbiddenException);
      await expect(service.update(admin, 2, { title: 'Renamed by an admin' })).resolves.toMatchObject({
        title: 'Renamed by an admin',
      });
    });

    it('enforces assignment rules', async () => {
      tickets.seedTicket({ id: 1, authorId: requester.id });

      await expect(service.update(admin, 1, { assigneeId: otherAgent.id })).resolves.toMatchObject({
        assignee: { id: otherAgent.id },
      });
      await expect(service.update(admin, 1, { assigneeId: requester.id })).rejects.toThrow(BadRequestException);

      const ownAssign = await service.update(agent, 1, { assigneeId: agent.id });
      expect(ownAssign.assignee?.id).toBe(agent.id);

      tickets.seedTicket({ id: 2, authorId: requester.id, assigneeId: admin.id, assignee: userFixture({ id: admin.id }) });
      await expect(service.update(agent, 2, { assigneeId: otherAgent.id })).rejects.toThrow(ForbiddenException);
      await expect(service.update(agent, 2, { assigneeId: null })).rejects.toThrow(ForbiddenException);
      await expect(service.update(admin, 2, { assigneeId: null })).resolves.toMatchObject({ assignee: null });
      await expect(service.update(requester, 1, { assigneeId: agent.id })).rejects.toThrow(ForbiddenException);
    });

    it('rejects empty patches', async () => {
      tickets.seedTicket({ id: 1, authorId: requester.id });
      await expect(service.update(agent, 1, {})).rejects.toThrow(BadRequestException);
    });
  });

  describe('addComment', () => {
    it('adds a comment for participants and notifies the other side', async () => {
      tickets.seedTicket({ id: 1, authorId: requester.id });
      const comment = await service.addComment(agent, 1, 'Working on it.');
      expect(comment.body).toBe('Working on it.');
      expect(notifications.notify).toHaveBeenCalledWith(expect.objectContaining({ kind: 'comment.added' }));
    });

    it('forbids outsiders', async () => {
      tickets.seedTicket({ id: 1, authorId: agent.id, title: 'Agent private ticket' });
      await expect(service.addComment(requester, 1, 'Can I see this?')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('SLA scan support', () => {
    it('finds breached tickets once and marks them alerted', async () => {
      const now = new Date('2026-01-06T00:00:00.000Z');
      tickets.seedTicket({ id: 1, authorId: requester.id, slaDueAt: new Date('2026-01-05T00:00:00.000Z') });
      tickets.seedTicket({
        id: 2,
        authorId: requester.id,
        status: TicketStatus.resolved,
        slaDueAt: new Date('2026-01-05T00:00:00.000Z'),
      });
      tickets.seedTicket({ id: 3, authorId: requester.id, slaDueAt: new Date('2026-01-07T00:00:00.000Z') });

      const first = await service.findBreachedUnnotified(now);
      expect(first.map((t) => t.id)).toEqual([1]);
      expect(first[0]?.slaBreached).toBe(true);

      await service.markSlaAlertSent([1], now);
      expect(await service.findBreachedUnnotified(now)).toHaveLength(0);
    });
  });
});
