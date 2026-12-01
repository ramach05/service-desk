import { z } from 'zod';

/** Roles known to the portal, mirroring the `Role` enum in the Prisma schema. */
export const roleSchema = z.enum(['requester', 'agent', 'admin']);
export type Role = z.infer<typeof roleSchema>;

/** Ticket lifecycle states, mirroring the `TicketStatus` enum in the Prisma schema. */
export const ticketStatusSchema = z.enum(['open', 'in_progress', 'resolved', 'closed']);
export type TicketStatus = z.infer<typeof ticketStatusSchema>;

/** Priorities with a default SLA each, mirroring the `TicketPriority` enum in the Prisma schema. */
export const ticketPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent']);
export type TicketPriority = z.infer<typeof ticketPrioritySchema>;

export const ROLES: readonly Role[] = ['requester', 'agent', 'admin'];
export const TICKET_STATUSES: readonly TicketStatus[] = ['open', 'in_progress', 'resolved', 'closed'];
export const TICKET_PRIORITIES: readonly TicketPriority[] = ['low', 'medium', 'high', 'urgent'];

/** Statuses where the ticket is still being worked on, so its SLA clock runs. */
export const ACTIVE_STATUSES: readonly TicketStatus[] = ['open', 'in_progress'];
