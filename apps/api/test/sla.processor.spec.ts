import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Job } from 'bullmq';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '../src/auth/auth-types.js';
import { CategoriesService } from '../src/categories/categories.service.js';
import { CategoriesRepository } from '../src/categories/categories.repository.js';
import { NotificationsProcessor } from '../src/queues/notifications.processor.js';
import { formatNotice, type NotificationJob } from '../src/queues/notification.contract.js';
import { SlaProcessor } from '../src/queues/sla.processor.js';
import { SLA_SCAN_JOB } from '../src/queues/queues.constants.js';

function slaJob(): Job {
  return { name: SLA_SCAN_JOB, data: {} } as unknown as Job;
}
import { TicketsGateway } from '../src/realtime/tickets.gateway.js';
import type { NotificationsProducer } from '../src/queues/notifications.producer.js';
import { TicketsService } from '../src/tickets/tickets.service.js';
import { UsersService } from '../src/users/users.service.js';
import { FakeTicketsRepository } from './fake-tickets.repository.js';
import { FakeUsersRepository, userFixture } from './fake-users.repository.js';
import type { Category } from '@prisma/client';

class EmptyCategoriesRepository extends CategoriesRepository {
  override async list(): Promise<Category[]> {
    return [];
  }
  override async findById(): Promise<Category | null> {
    return null;
  }
  override async findByName(): Promise<Category | null> {
    return null;
  }
  override async create(): Promise<Category> {
    throw new Error('not used');
  }
  override async update(): Promise<Category | null> {
    return null;
  }
  override async delete(): Promise<boolean> {
    return false;
  }
}

describe('NotificationsProcessor', () => {
  it('renders the simulated notice line', () => {
    const job: NotificationJob = {
      kind: 'ticket.created',
      ticketId: 7,
      ticketTitle: 'VPN down',
      recipient: 'it-agents@servicedesk.local',
    };
    expect(formatNotice(job)).toBe(
      '[notify:ticket.created] ticket #7 "VPN down" -> it-agents@servicedesk.local',
    );
  });

  it('logs the notice when the job runs', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const job = { name: 'notify', data: { kind: 'comment.added', ticketId: 1, ticketTitle: 'T', recipient: 'a@b.c' } } as unknown as Job<NotificationJob>;
    await new NotificationsProcessor().process(job);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('[notify:comment.added]'));
    log.mockRestore();
  });
});

describe('SlaProcessor', () => {
  const admin: AuthUser = { id: 1, email: 'admin@servicedesk.local', name: 'Alex', role: 'admin' };

  let tickets: FakeTicketsRepository;
  let service: TicketsService;
  let gateway: TicketsGateway;
  let notifications: { notify: ReturnType<typeof vi.fn> };
  let processor: SlaProcessor;

  beforeEach(() => {
    tickets = new FakeTicketsRepository();
    gateway = new TicketsGateway(new JwtService({ secret: 'test' }));
    notifications = { notify: vi.fn().mockResolvedValue(undefined) };
    service = new TicketsService(
      tickets,
      new CategoriesService(new EmptyCategoriesRepository()),
      new UsersService(new FakeUsersRepository(userFixture({ id: 1 }))),
      gateway,
      notifications as unknown as NotificationsProducer,
    );
    processor = new SlaProcessor(service, gateway, notifications as unknown as NotificationsProducer);
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('alerts each breached ticket exactly once', async () => {
    tickets.seedTicket({
      id: 1,
      authorId: 10,
      slaDueAt: new Date(Date.now() - 60_000),
      assigneeId: 20,
      assignee: userFixture({ id: 20 }),
    });
    tickets.seedTicket({ id: 2, authorId: 10, slaDueAt: new Date(Date.now() + 3_600_000) });

    const breached = vi.spyOn(gateway, 'slaBreached');
    expect(await processor.process(slaJob())).toEqual({ alerted: 1 });
    expect(breached).toHaveBeenCalledTimes(1);
    expect(notifications.notify).toHaveBeenCalledWith(expect.objectContaining({ kind: 'ticket.sla-breached' }));

    expect(await processor.process(slaJob())).toEqual({ alerted: 0 });
    expect(breached).toHaveBeenCalledTimes(1);
  });

  it('marks the ticket as alerted so the next scan skips it', async () => {
    tickets.seedTicket({ id: 1, authorId: admin.id, slaDueAt: new Date(Date.now() - 1000) });
    await processor.process(slaJob());
    const stored = await tickets.findById(1);
    expect(stored?.slaAlertSentAt).toBeInstanceOf(Date);
  });
});
