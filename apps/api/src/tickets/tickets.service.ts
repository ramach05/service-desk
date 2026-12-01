import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';

import { canTransition, computeSlaDueAt } from '@service-desk/shared';

import type { AuthUser } from '../auth/auth-types.js';
import { isStaff } from '../common/roles.js';
import { CategoriesService } from '../categories/categories.service.js';
import { TicketsGateway } from '../realtime/tickets.gateway.js';
import { NotificationsProducer } from '../queues/notifications.producer.js';
import { UsersService } from '../users/users.service.js';
import { CommentResponseDto, TicketDetailResponseDto, TicketResponseDto } from './dto/ticket-response.dto.js';
import type { CreateTicketDto, ListTicketsDto, UpdateTicketDto } from './dto/ticket-requests.dto.js';
import type { TicketDetailView, TicketPatch } from './ticket.model.js';
import { TICKETS_REPOSITORY, type TicketsRepository } from './tickets.repository.js';

const STAFF_RECIPIENT = 'it-agents@servicedesk.local';

/** Ticket lifecycle: RBAC, SLA computation, realtime fan-out and queue hooks. */
@Injectable()
export class TicketsService {
  constructor(
    @Inject(TICKETS_REPOSITORY) private readonly tickets: TicketsRepository,
    private readonly categories: CategoriesService,
    private readonly users: UsersService,
    private readonly realtime: TicketsGateway,
    private readonly notifications: NotificationsProducer,
  ) {}

  async create(viewer: AuthUser, dto: CreateTicketDto): Promise<TicketResponseDto> {
    const category = await this.categories.resolve(dto.categoryId ?? null);
    const createdAt = new Date();
    const slaDueAt = computeSlaDueAt(createdAt, dto.priority, category?.slaHours);
    const view = await this.tickets.create({
      title: dto.title,
      description: dto.description,
      priority: dto.priority,
      categoryId: category?.id ?? null,
      authorId: viewer.id,
      slaDueAt,
      createdAt,
    });
    const ticket = TicketResponseDto.from(view, createdAt);
    this.realtime.ticketCreated(ticket);
    void this.notifications.notify({
      kind: 'ticket.created',
      ticketId: ticket.id,
      ticketTitle: ticket.title,
      recipient: STAFF_RECIPIENT,
    });
    return ticket;
  }

  async list(viewer: AuthUser, query: ListTicketsDto): Promise<{
    items: TicketResponseDto[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const filter = {
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      ...(query.status !== undefined && { status: query.status }),
      ...(query.priority !== undefined && { priority: query.priority }),
      ...(query.categoryId !== undefined && { categoryId: query.categoryId }),
      ...(query.assigneeId !== undefined && { assigneeId: query.assigneeId }),
      ...(query.search !== undefined && { search: query.search }),
      ...(query.mine || !isStaff(viewer.role) ? { participantId: viewer.id } : {}),
      sortBy: query.sortBy,
      order: query.order,
    };
    const { items, total } = await this.tickets.list(filter);
    return { items: items.map((item) => TicketResponseDto.from(item)), total, page: query.page, pageSize: query.pageSize };
  }

  async getDetail(viewer: AuthUser, id: number): Promise<TicketDetailResponseDto> {
    const detail = await this.loadVisible(viewer, id);
    return TicketDetailResponseDto.fromDetail(detail);
  }

  async update(viewer: AuthUser, id: number, dto: UpdateTicketDto): Promise<TicketResponseDto> {
    const current = await this.loadVisible(viewer, id);
    const patch: TicketPatch = {};

    if (dto.title !== undefined || dto.description !== undefined) {
      this.assertCanEditContent(viewer, current);
      if (dto.title !== undefined) patch.title = dto.title;
      if (dto.description !== undefined) patch.description = dto.description;
    }

    if (dto.priority !== undefined) {
      if (!isStaff(viewer.role)) throw new ForbiddenException('Only staff can change priority');
      patch.priority = dto.priority;
      patch.slaDueAt = computeSlaDueAt(current.createdAt, dto.priority, current.category?.slaHours);
    }

    if (dto.assigneeId !== undefined) {
      patch.assigneeId = await this.resolveAssignee(viewer, dto.assigneeId);
    }

    const statusChanged = dto.status !== undefined && dto.status !== current.status;
    if (dto.status !== undefined && statusChanged) {
      if (!canTransition(current.status, dto.status, viewer.role)) {
        throw new ForbiddenException(`Cannot move ticket from ${current.status} to ${dto.status}`);
      }
      if (viewer.role === 'requester' && current.authorId !== viewer.id) {
        throw new ForbiddenException('Requesters act only on their own tickets');
      }
      patch.status = dto.status;
      patch.resolvedAt = dto.status === 'resolved' ? new Date() : null;
    }

    if (Object.keys(patch).length === 0) throw new BadRequestException('Nothing to update');

    const view = await this.tickets.update(id, patch);
    const ticket = TicketResponseDto.from(view);
    this.realtime.ticketUpdated(ticket);
    if (patch.assigneeId !== undefined && patch.assigneeId !== null && patch.assigneeId !== current.assigneeId) {
      void this.notifications.notify({
        kind: 'ticket.assigned',
        ticketId: ticket.id,
        ticketTitle: ticket.title,
        recipient: ticket.assignee?.email ?? STAFF_RECIPIENT,
      });
    }
    if (statusChanged) {
      void this.notifications.notify({
        kind: 'ticket.status-changed',
        ticketId: ticket.id,
        ticketTitle: ticket.title,
        recipient: ticket.author.email,
      });
    }
    return ticket;
  }

  async addComment(viewer: AuthUser, id: number, body: string): Promise<CommentResponseDto> {
    const detail = await this.loadVisible(viewer, id);
    const updated = await this.tickets.addComment(id, viewer.id, body);
    if (!updated) throw new NotFoundException(`Ticket ${id} not found`);
    const comment = updated.comments[updated.comments.length - 1];
    if (!comment) throw new NotFoundException('Comment was not persisted');
    this.realtime.commentAdded(id);
    void this.notifications.notify({
      kind: 'comment.added',
      ticketId: detail.id,
      ticketTitle: detail.title,
      recipient: isStaff(viewer.role) ? detail.author.email : STAFF_RECIPIENT,
    });
    return CommentResponseDto.from(comment);
  }

  /** SLA rows the scheduled scan has not alerted about yet. */
  async findBreachedUnnotified(now: Date): Promise<TicketResponseDto[]> {
    const rows = await this.tickets.findBreachedUnnotified(now);
    return rows.map((row) => TicketResponseDto.from(row, now));
  }

  markSlaAlertSent(ticketIds: number[], at: Date): Promise<void> {
    return this.tickets.markSlaAlertSent(ticketIds, at);
  }

  private async loadVisible(viewer: AuthUser, id: number): Promise<TicketDetailView> {
    const detail = await this.tickets.findById(id);
    if (!detail) throw new NotFoundException(`Ticket ${id} not found`);
    if (!isStaff(viewer.role) && detail.authorId !== viewer.id) {
      throw new ForbiddenException('Tickets are visible to their author and staff only');
    }
    return detail;
  }

  private assertCanEditContent(viewer: AuthUser, ticket: TicketDetailView): void {
    if (viewer.role === 'admin') return;
    const isAuthorOfOpenTicket = ticket.authorId === viewer.id && (ticket.status === 'open' || ticket.status === 'in_progress');
    if (!isAuthorOfOpenTicket) {
      throw new ForbiddenException('Ticket content is editable by its author (while active) or an admin');
    }
  }

  private async resolveAssignee(viewer: AuthUser, assigneeId: number | null): Promise<number | null> {
    if (viewer.role === 'requester') throw new ForbiddenException('Only staff can assign tickets');
    if (assigneeId === null) {
      if (viewer.role !== 'admin') throw new ForbiddenException('Only an admin can clear the assignee');
      return null;
    }
    const assignee = await this.users.findOrFail(assigneeId);
    if (!isStaff(assignee.role)) throw new BadRequestException('Assignee must be an agent or an admin');
    if (viewer.role === 'agent' && assigneeId !== viewer.id) {
      throw new ForbiddenException('Agents can only assign tickets to themselves');
    }
    return assigneeId;
  }
}
