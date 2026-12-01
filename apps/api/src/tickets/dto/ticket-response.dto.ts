import { ApiProperty } from '@nestjs/swagger';
import type { Category, User } from '@prisma/client';
import { TicketPriority, TicketStatus } from '@prisma/client';

import { isSlaAtRisk, isSlaBreached } from '@service-desk/shared';
import type { TicketDetailDto, TicketDto, TicketPersonDto } from '@service-desk/shared';

import type { TicketDetailView, TicketListView, TicketView } from '../ticket.model.js';

function person(user: User): TicketPersonDto {
  return { id: user.id, name: user.name, email: user.email };
}

function category(category: Category | null): { id: number; name: string; slaHours: number } | null {
  return category ? { id: category.id, name: category.name, slaHours: category.slaHours } : null;
}

export class CommentResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  body!: string;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  author!: TicketPersonDto;

  static from(comment: { id: number; body: string; createdAt: Date; author: User }): CommentResponseDto {
    const dto = new CommentResponseDto();
    dto.id = comment.id;
    dto.body = comment.body;
    dto.createdAt = comment.createdAt.toISOString();
    dto.author = person(comment.author);
    return dto;
  }
}

/** Ticket projection with derived SLA flags. */
export class TicketResponseDto implements TicketDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ enum: TicketStatus })
  status!: TicketStatus;

  @ApiProperty({ enum: TicketPriority })
  priority!: TicketPriority;

  @ApiProperty({ nullable: true })
  category!: { id: number; name: string; slaHours: number } | null;

  @ApiProperty()
  author!: TicketPersonDto;

  @ApiProperty({ nullable: true })
  assignee!: TicketPersonDto | null;

  @ApiProperty({ nullable: true })
  slaDueAt!: string | null;

  @ApiProperty({ description: 'SLA deadline already missed while the ticket is active.' })
  slaBreached!: boolean;

  @ApiProperty({ description: 'SLA deadline within the warning window.' })
  slaAtRisk!: boolean;

  @ApiProperty({ nullable: true })
  resolvedAt!: string | null;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;

  @ApiProperty()
  commentCount!: number;

  static from(view: TicketView | TicketListView | TicketDetailView, now: Date = new Date()): TicketResponseDto {
    const dto = new TicketResponseDto();
    dto.id = view.id;
    dto.title = view.title;
    dto.description = view.description;
    dto.status = view.status;
    dto.priority = view.priority;
    dto.category = category(view.category);
    dto.author = person(view.author);
    dto.assignee = view.assignee ? person(view.assignee) : null;
    dto.slaDueAt = view.slaDueAt ? view.slaDueAt.toISOString() : null;
    dto.slaBreached = isSlaBreached(view.slaDueAt, view.status, now);
    dto.slaAtRisk = isSlaAtRisk(view.slaDueAt, view.status, now);
    dto.resolvedAt = view.resolvedAt ? view.resolvedAt.toISOString() : null;
    dto.createdAt = view.createdAt.toISOString();
    dto.updatedAt = view.updatedAt.toISOString();
    dto.commentCount = '_count' in view ? view._count.comments : 'comments' in view ? view.comments.length : 0;
    return dto;
  }
}

export class TicketDetailResponseDto extends TicketResponseDto implements TicketDetailDto {
  @ApiProperty({ type: CommentResponseDto, isArray: true })
  comments!: CommentResponseDto[];

  static fromDetail(view: TicketDetailView, now: Date = new Date()): TicketDetailResponseDto {
    const detail = new TicketDetailResponseDto();
    Object.assign(detail, TicketResponseDto.from(view, now));
    detail.comments = view.comments.map(CommentResponseDto.from);
    return detail;
  }
}
