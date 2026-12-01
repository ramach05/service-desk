import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { PaginatedDto } from '@service-desk/shared';

import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/auth-types.js';
import { CommentResponseDto, TicketDetailResponseDto, TicketResponseDto } from './dto/ticket-response.dto.js';
import { CreateCommentDto, CreateTicketDto, ListTicketsDto, UpdateTicketDto } from './dto/ticket-requests.dto.js';
import { TicketsService } from './tickets.service.js';

@ApiTags('tickets')
@ApiBearerAuth()
@Controller('tickets')
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: TicketResponseDto })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTicketDto): Promise<TicketResponseDto> {
    return this.tickets.create(user, dto);
  }

  @Get()
  @ApiOkResponse({ type: TicketResponseDto, isArray: false })
  list(@CurrentUser() user: AuthUser, @Query() query: ListTicketsDto): Promise<PaginatedDto<TicketResponseDto>> {
    return this.tickets.list(user, query);
  }

  @Get(':id')
  @ApiOkResponse({ type: TicketDetailResponseDto })
  detail(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number): Promise<TicketDetailResponseDto> {
    return this.tickets.getDetail(user, id);
  }

  @Patch(':id')
  @ApiOkResponse({ type: TicketResponseDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTicketDto,
  ): Promise<TicketResponseDto> {
    return this.tickets.update(user, id, dto);
  }

  @Post(':id/comments')
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: CommentResponseDto })
  addComment(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateCommentDto,
  ): Promise<CommentResponseDto> {
    return this.tickets.addComment(user, id, dto.body);
  }
}
