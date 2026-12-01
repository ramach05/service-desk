import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Roles('agent', 'admin')
  @Get('agents')
  @ApiOkResponse({ type: UserResponseDto, isArray: true })
  listAgents(): Promise<UserResponseDto[]> {
    return this.users.listStaff().then((rows) => rows.map(UserResponseDto.from));
  }
}
