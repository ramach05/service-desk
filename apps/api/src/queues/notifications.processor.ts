import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';

import { formatNotice, type NotificationJob } from './notification.contract.js';
import { NOTIFICATIONS_QUEUE } from './queues.constants.js';

/**
 * Simulated mailer: logs the notice instead of calling an SMTP provider.
 * Keeps the same consumer shape a real notification service would have.
 */
@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  override async process(job: Job<NotificationJob>): Promise<void> {
    this.logger.log(formatNotice(job.data));
  }
}
