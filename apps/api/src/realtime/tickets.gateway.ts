import { Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, type Socket } from 'socket.io';

import { REALTIME_EVENTS, type CommentAddedEvent, type SlaBreachedEvent, type TicketChangedEvent } from '@service-desk/shared';

import { ACCESS_JWT } from '../auth/auth.service.js';
import type { TicketResponseDto } from '../tickets/dto/ticket-response.dto.js';

export const TICKETS_ROOM = 'tickets';

/**
 * Single broadcast room for authenticated clients. Handshake carries the
 * access token in `auth.token`; unauthenticated sockets are dropped.
 */
@Injectable()
@WebSocketGateway({ namespace: '/' })
export class TicketsGateway implements OnGatewayConnection {
  private readonly logger = new Logger(TicketsGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(@Inject(ACCESS_JWT) private readonly jwt: JwtService) {}

  handleConnection(client: Socket): void {
    const token = client.handshake.auth?.token as string | undefined;
    if (!token) {
      this.logger.debug('socket rejected: no token');
      client.disconnect();
      return;
    }
    try {
      this.jwt.verify<{ typ: string }>(token);
      void client.join(TICKETS_ROOM);
    } catch {
      this.logger.debug('socket rejected: invalid token');
      client.disconnect();
    }
  }

  ticketCreated(ticket: TicketResponseDto): void {
    this.broadcast<TicketChangedEvent>(REALTIME_EVENTS.ticketCreated, { ticket });
  }

  ticketUpdated(ticket: TicketResponseDto): void {
    this.broadcast<TicketChangedEvent>(REALTIME_EVENTS.ticketUpdated, { ticket });
  }

  commentAdded(ticketId: number): void {
    this.broadcast<CommentAddedEvent>(REALTIME_EVENTS.commentAdded, { ticketId });
  }

  slaBreached(ticket: TicketResponseDto): void {
    this.broadcast<SlaBreachedEvent>(REALTIME_EVENTS.slaBreached, { ticket });
  }

  private broadcast<T>(event: string, payload: T): void {
    this.server?.to(TICKETS_ROOM).emit(event, payload);
  }
}
