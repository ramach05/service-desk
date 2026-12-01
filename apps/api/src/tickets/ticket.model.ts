import type { Category, Comment, Ticket, User } from '@prisma/client';

/** Ticket joined with author, assignee and category. */
export interface TicketView extends Ticket {
  category: Category | null;
  author: User;
  assignee: User | null;
}

/** List projection: joined ticket plus a comment count. */
export interface TicketListView extends TicketView {
  _count: { comments: number };
}

/** Detail projection: joined ticket plus its comments. */
export interface TicketDetailView extends TicketView {
  comments: (Comment & { author: User })[];
}

/** Columns a service may change on an existing ticket. */
export interface TicketPatch {
  status?: Ticket['status'];
  priority?: Ticket['priority'];
  title?: string;
  description?: string;
  assigneeId?: number | null;
  slaDueAt?: Date | null;
  resolvedAt?: Date | null;
}

/** Columns needed to persist a new ticket. */
export interface TicketCreateData {
  title: string;
  description: string;
  priority: Ticket['priority'];
  categoryId: number | null;
  authorId: number;
  slaDueAt: Date;
  createdAt: Date;
}
