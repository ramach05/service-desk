import { Module } from '@nestjs/common';

import { TicketsModule } from '../tickets/tickets.module.js';
import { MetricsController } from './metrics.controller.js';
import { MetricsService } from './metrics.service.js';

@Module({
  imports: [TicketsModule],
  controllers: [MetricsController],
  providers: [MetricsService],
})
export class MetricsModule {}
