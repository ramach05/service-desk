import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';

import { NOTIFICATIONS_QUEUE, NOTIFY_JOB } from './queues.constants.js';
import type { NotificationJob } from './notification.contract.js';

/**
 * Enqueues simulated notifications. Redis outages must never fail the
 * business operation that triggered them, so errors are logged and swallowed.
 */
@Injectable()
export class NotificationsProducer {
  private readonly logger = new Logger(NotificationsProducer.name);

  constructor(@InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue) {}

  async notify(job: NotificationJob): Promise<void> {
    try {
      await this.queue.add(NOTIFY_JOB, job, { removeOnComplete: 100, removeOnFail: 50 });
    } catch (error) {
      this.logger.warn(`notifications queue unavailable: ${describe(error)}`);
    }
  }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
