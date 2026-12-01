import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job, Queue } from 'bullmq';

import { TicketsGateway } from '../realtime/tickets.gateway.js';
import { NotificationsProducer } from './notifications.producer.js';
import { TicketsService } from '../tickets/tickets.service.js';
import type { TicketResponseDto } from '../tickets/dto/ticket-response.dto.js';
import { SLA_QUEUE, SLA_SCAN_CRON, SLA_SCAN_JOB } from './queues.constants.js';

/** Registers the recurring SLA scan; the stable scheduler id survives restarts. */
@Injectable()
export class SlaScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(SlaScheduler.name);

  constructor(@InjectQueue(SLA_QUEUE) private readonly slaQueue: Queue) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.slaQueue.upsertJobScheduler(SLA_SCAN_JOB, { pattern: SLA_SCAN_CRON }, {
        name: SLA_SCAN_JOB,
        opts: { removeOnComplete: true },
      });
    } catch (error) {
      this.logger.warn(`SLA scheduler registration deferred: ${error instanceof Error ? error.message : error}`);
    }
  }
}

@Processor(SLA_QUEUE)
export class SlaProcessor extends WorkerHost {
  private readonly logger = new Logger(SlaProcessor.name);

  constructor(
    private readonly tickets: TicketsService,
    private readonly realtime: TicketsGateway,
    private readonly notifications: NotificationsProducer,
  ) {
    super();
  }

  override async process(job: Job): Promise<{ alerted: number }> {
    if (job.name !== SLA_SCAN_JOB) return { alerted: 0 };
    const now = new Date();
    const breached = await this.tickets.findBreachedUnnotified(now);
    for (const ticket of breached) {
      await this.tickets.markSlaAlertSent([ticket.id], now);
      this.emit(ticket);
    }
    if (breached.length > 0) {
      this.logger.log(`SLA scan alerted ${breached.length} ticket(s)`);
    }
    return { alerted: breached.length };
  }

  private emit(ticket: TicketResponseDto): void {
    this.realtime.slaBreached(ticket);
    void this.notifications.notify({
      kind: 'ticket.sla-breached',
      ticketId: ticket.id,
      ticketTitle: ticket.title,
      recipient: ticket.assignee?.email ?? 'it-agents@servicedesk.local',
    });
  }
}
