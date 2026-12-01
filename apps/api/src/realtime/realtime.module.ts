import { Global, Module } from '@nestjs/common';

import { TicketsGateway } from './tickets.gateway.js';

@Global()
@Module({
  providers: [TicketsGateway],
  exports: [TicketsGateway],
})
export class RealtimeModule {}
