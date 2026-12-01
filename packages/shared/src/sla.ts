import { ACTIVE_STATUSES, type TicketPriority, type TicketStatus } from './enums.js';

const HOUR_MS = 3_600_000;

/** Default resolution window per priority, hours. A category override wins when set. */
export const PRIORITY_SLA_HOURS: Record<TicketPriority, number> = {
  low: 72,
  medium: 48,
  high: 24,
  urgent: 8,
};

/** Remaining time below which an active ticket is shown as "at risk". */
export const SLA_WARNING_HOURS = 4;

/**
 * Effective SLA window for a ticket: the category override when present
 * and positive, otherwise the priority default.
 */
export function slaHoursFor(priority: TicketPriority, categorySlaHours: number | null | undefined): number {
  if (categorySlaHours !== null && categorySlaHours !== undefined && categorySlaHours > 0) {
    return categorySlaHours;
  }
  return PRIORITY_SLA_HOURS[priority];
}

/** Deadline the ticket had to be resolved by, from its creation time. */
export function computeSlaDueAt(
  createdAt: Date,
  priority: TicketPriority,
  categorySlaHours: number | null | undefined,
): Date {
  return new Date(createdAt.getTime() + slaHoursFor(priority, categorySlaHours) * HOUR_MS);
}

/** True while the SLA clock runs and the deadline is already in the past. */
export function isSlaBreached(
  slaDueAt: Date | null | undefined,
  status: TicketStatus,
  now: Date = new Date(),
): boolean {
  if (!slaDueAt || !ACTIVE_STATUSES.includes(status)) return false;
  return now.getTime() > slaDueAt.getTime();
}

/** True while the deadline is near but not missed yet. */
export function isSlaAtRisk(
  slaDueAt: Date | null | undefined,
  status: TicketStatus,
  now: Date = new Date(),
  warningHours: number = SLA_WARNING_HOURS,
): boolean {
  if (!slaDueAt || !ACTIVE_STATUSES.includes(status)) return false;
  if (isSlaBreached(slaDueAt, status, now)) return false;
  return slaDueAt.getTime() - now.getTime() <= warningHours * HOUR_MS;
}
