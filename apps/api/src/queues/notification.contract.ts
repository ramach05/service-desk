/** What happened; each kind maps to one simulated channel in the processor. */
export type NotificationKind =
  | 'ticket.created'
  | 'ticket.assigned'
  | 'ticket.status-changed'
  | 'comment.added'
  | 'ticket.sla-breached';

/** Payload of a `notify` job in the notifications queue. */
export interface NotificationJob {
  kind: NotificationKind;
  ticketId: number;
  ticketTitle: string;
  recipient: string;
}

/** Renders the log line the fake mailer would send. Exported for tests. */
export function formatNotice(job: NotificationJob): string {
  return `[notify:${job.kind}] ticket #${job.ticketId} "${job.ticketTitle}" -> ${job.recipient}`;
}
