import type { TicketDto } from './schemas.js';

/** Server-to-client socket.io events for realtime list updates. */
export const REALTIME_EVENTS = {
  ticketCreated: 'ticket:created',
  ticketUpdated: 'ticket:updated',
  commentAdded: 'ticket:commented',
  slaBreached: 'ticket:sla-breached',
} as const;

export type RealtimeEventName = (typeof REALTIME_EVENTS)[keyof typeof REALTIME_EVENTS];

/** Payload of `ticket:created` and `ticket:updated`. */
export interface TicketChangedEvent {
  ticket: TicketDto;
}

/** Payload of `ticket:commented`. */
export interface CommentAddedEvent {
  ticketId: number;
}

/** Payload of `ticket:sla-breached`. */
export interface SlaBreachedEvent {
  ticket: TicketDto;
}
