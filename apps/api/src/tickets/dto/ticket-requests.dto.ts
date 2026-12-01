import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TicketPriority, TicketStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateTicketDto {
  @ApiProperty({ example: 'VPN disconnects every 10 minutes' })
  @IsString()
  @Length(3, 140)
  title!: string;

  @ApiProperty({ example: 'Since Monday morning the office VPN drops every ten minutes.' })
  @IsString()
  @Length(5, 4000)
  description!: string;

  @ApiProperty({ enum: TicketPriority })
  @IsEnum(TicketPriority)
  priority!: TicketPriority;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @ValidateIf((_, value: unknown) => value !== null && value !== undefined)
  @IsInt()
  @Min(1)
  categoryId?: number | null;
}

export class UpdateTicketDto {
  @ApiPropertyOptional({ enum: TicketStatus })
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @ApiPropertyOptional({ enum: TicketPriority })
  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(3, 140)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(5, 4000)
  description?: string;

  @ApiPropertyOptional({ type: Number, nullable: true, description: 'Id of an agent or admin; null clears the assignee.' })
  @ValidateIf((_, value: unknown) => value !== null && value !== undefined)
  @IsInt()
  @Min(1)
  assigneeId?: number | null;
}

export class CreateCommentDto {
  @ApiProperty({ example: 'Reinstalled the VPN client, still dropping.' })
  @IsString()
  @Length(1, 2000)
  body!: string;
}

/** Query string of the tickets list endpoint; mirrors `ticketListQuerySchema` in shared. */
export class ListTicketsDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;

  @ApiPropertyOptional({ enum: TicketStatus })
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @ApiPropertyOptional({ enum: TicketPriority })
  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @ApiPropertyOptional({ type: Number })
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  @IsOptional()
  categoryId?: number;

  @ApiPropertyOptional({ type: Number })
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  @IsOptional()
  assigneeId?: number;

  @ApiPropertyOptional({ description: 'Only tickets the caller authored or is assigned to.' })
  @Transform(({ value }) => (value === undefined ? undefined : value === 'true' || value === true))
  @IsBoolean()
  @IsOptional()
  mine?: boolean;

  @ApiPropertyOptional({ maxLength: 140 })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  search?: string;

  @ApiPropertyOptional({ enum: ['createdAt', 'updatedAt', 'slaDueAt'], default: 'createdAt' })
  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'slaDueAt'])
  sortBy: 'createdAt' | 'updatedAt' | 'slaDueAt' = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';
}
