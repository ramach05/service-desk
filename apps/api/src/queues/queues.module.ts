import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';

import { AppConfig } from '../config/app-config.js';
import { NotificationsProcessor } from './notifications.processor.js';
import { NotificationsProducer } from './notifications.producer.js';
import { createRedisConnection } from './redis-connection.js';
import { NOTIFICATIONS_QUEUE, SLA_QUEUE } from './queues.constants.js';

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({ connection: createRedisConnection(config.redisUrl) }),
    }),
    BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE }, { name: SLA_QUEUE }),
  ],
  providers: [NotificationsProducer, NotificationsProcessor],
  exports: [NotificationsProducer, BullModule],
})
export class QueuesModule {}
