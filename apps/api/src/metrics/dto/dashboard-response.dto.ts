import { ApiProperty } from '@nestjs/swagger';
import { TicketPriority, TicketStatus } from '@prisma/client';

import type { DashboardDto } from '@service-desk/shared';

/** Aggregates for the agent/admin dashboard. */
export class DashboardResponseDto implements DashboardDto {
  @ApiProperty()
  total!: number;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'number' } })
  byStatus!: Record<TicketStatus, number>;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'number' } })
  byPriority!: Record<TicketPriority, number>;

  @ApiProperty()
  breached!: number;

  @ApiProperty()
  atRisk!: number;

  @ApiProperty()
  resolvedLast7Days!: number;

  @ApiProperty({ type: Number, nullable: true, description: 'Mean time to resolve, hours, last 30 days.' })
  avgResolutionHours!: number | null;

  @ApiProperty()
  unassigned!: number;
}
