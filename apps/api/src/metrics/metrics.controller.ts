import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Roles } from '../auth/decorators/roles.decorator.js';
import { DashboardResponseDto } from './dto/dashboard-response.dto.js';
import { MetricsService } from './metrics.service.js';

@ApiTags('metrics')
@ApiBearerAuth()
@Roles('agent', 'admin')
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get('dashboard')
  @ApiOkResponse({ type: DashboardResponseDto })
  dashboard(): Promise<DashboardResponseDto> {
    return this.metrics.dashboard();
  }
}
