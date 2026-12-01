import type { Role, TicketStatus } from './enums.js';

/** Base lifecycle graph; who may walk each edge is role-dependent. */
const TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  open: ['in_progress', 'closed'],
  in_progress: ['resolved', 'open'],
  resolved: ['closed', 'in_progress'],
  closed: [],
};

/**
 * Statuses the given role may move the ticket to from its current one.
 * Requesters only confirm closure of resolved tickets; admins may reopen
 * a closed ticket.
 */
export function allowedTransitions(from: TicketStatus, role: Role): TicketStatus[] {
  if (role === 'requester') {
    return from === 'resolved' ? ['closed'] : [];
  }
  const base = [...TRANSITIONS[from]];
  if (role === 'admin' && from === 'closed') return ['open'];
  return base;
}

/** Whether the transition is legal for the role. */
export function canTransition(from: TicketStatus, to: TicketStatus, role: Role): boolean {
  return allowedTransitions(from, role).includes(to);
}
