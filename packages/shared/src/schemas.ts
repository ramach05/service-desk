import { z } from 'zod';

import type { Role, TicketPriority, TicketStatus } from './enums.js';
import { ticketPrioritySchema, ticketStatusSchema } from './enums.js';

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().min(2).max(60),
  email: z.email(),
  password: z.string().min(8).max(72),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const categoryInputSchema = z.object({
  name: z.string().min(2).max(60),
  slaHours: z.number().int().min(1).max(8760),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const ticketCreateSchema = z.object({
  title: z.string().min(3).max(140),
  description: z.string().min(5).max(4000),
  priority: ticketPrioritySchema,
  categoryId: z.number().int().positive().nullish(),
});
export type TicketCreateInput = z.infer<typeof ticketCreateSchema>;

export const ticketUpdateSchema = z.object({
  status: ticketStatusSchema.optional(),
  priority: ticketPrioritySchema.optional(),
  title: z.string().min(3).max(140).optional(),
  description: z.string().min(5).max(4000).optional(),
  assigneeId: z.number().int().positive().nullish(),
});
export type TicketUpdateInput = z.infer<typeof ticketUpdateSchema>;

export const commentCreateSchema = z.object({
  body: z.string().min(1).max(2000),
});
export type CommentCreateInput = z.infer<typeof commentCreateSchema>;

export const ticketListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: ticketStatusSchema.optional(),
  priority: ticketPrioritySchema.optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  assigneeId: z.coerce.number().int().positive().optional(),
  mine: z.coerce.boolean().optional(),
  search: z.string().max(140).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'slaDueAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
export type TicketListQuery = z.infer<typeof ticketListQuerySchema>;

/** Authenticated user as returned by the api. */
export interface UserDto {
  id: number;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
}

/** Ticket category with its optional SLA override. */
export interface CategoryDto {
  id: number;
  name: string;
  slaHours: number;
}

/** Author/assignee snapshot embedded into tickets. */
export interface TicketPersonDto {
  id: number;
  name: string;
  email: string;
}

/** Comment with its author. */
export interface CommentDto {
  id: number;
  body: string;
  createdAt: string;
  author: TicketPersonDto;
}

/** Ticket with joined relations and derived SLA flags. */
export interface TicketDto {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: CategoryDto | null;
  author: TicketPersonDto;
  assignee: TicketPersonDto | null;
  slaDueAt: string | null;
  slaBreached: boolean;
  slaAtRisk: boolean;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
}

/** Ticket detail page payload: ticket plus its comments. */
export interface TicketDetailDto extends TicketDto {
  comments: CommentDto[];
}

/** Body returned by the login and refresh endpoints. */
export interface AuthTokensDto {
  accessToken: string;
  user: UserDto;
}

/** One page of a paginated collection. */
export interface PaginatedDto<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Aggregates for the agent/admin dashboard. */
export interface DashboardDto {
  total: number;
  byStatus: Record<TicketStatus, number>;
  byPriority: Record<TicketPriority, number>;
  breached: number;
  atRisk: number;
  resolvedLast7Days: number;
  avgResolutionHours: number | null;
  unassigned: number;
}
