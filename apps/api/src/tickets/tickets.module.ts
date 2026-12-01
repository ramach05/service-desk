import { Module } from '@nestjs/common';

import { CategoriesModule } from '../categories/categories.module.js';
import { RealtimeModule } from '../realtime/realtime.module.js';
import { QueuesModule } from '../queues/queues.module.js';
import { SlaProcessor, SlaScheduler } from '../queues/sla.processor.js';
import { UsersModule } from '../users/users.module.js';
import { PrismaTicketsRepository } from './prisma-tickets.repository.js';
import { TicketsController } from './tickets.controller.js';
import { TICKETS_REPOSITORY } from './tickets.repository.js';
import { TicketsService } from './tickets.service.js';

@Module({
  imports: [CategoriesModule, UsersModule, RealtimeModule, QueuesModule],
  controllers: [TicketsController],
  providers: [
    TicketsService,
    SlaProcessor,
    SlaScheduler,
    { provide: TICKETS_REPOSITORY, useClass: PrismaTicketsRepository },
  ],
  exports: [TicketsService, TICKETS_REPOSITORY],
})
export class TicketsModule {}
