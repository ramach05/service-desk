import type { Role } from '@prisma/client';

/** Agents and admins handle queues and see all tickets. */
export function isStaff(role: Role): boolean {
  return role === 'agent' || role === 'admin';
}
