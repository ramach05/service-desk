import {
  Body,
  Controller,
  Cookies,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { AppConfig } from '../config/app-config.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import { UsersService } from '../users/users.service.js';
import type { AuthUser } from './auth-types.js';
import { AuthService, type AuthSession } from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { AuthSessionDto } from './dto/auth-session.dto.js';
import { LoginDto, RegisterDto } from './dto/auth-requests.dto.js';
import { Public } from './decorators/public.decorator.js';

export const REFRESH_COOKIE = 'sd_refresh';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
    private readonly config: AppConfig,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiResponse({ status: HttpStatus.CREATED, type: AuthSessionDto })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionDto> {
    return this.session(await this.auth.register(dto), res);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({ status: HttpStatus.OK, type: AuthSessionDto })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionDto> {
    return this.session(await this.auth.login(dto), res);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOperation({
    description: 'Exchanges the httpOnly refresh cookie for a new access token and rotates the cookie.',
  })
  @ApiResponse({ status: HttpStatus.OK, type: AuthSessionDto })
  async refresh(
    @Cookies(REFRESH_COOKIE) refreshToken: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthSessionDto> {
    if (!refreshToken) throw new UnauthorizedException('Missing refresh cookie');
    return this.session(await this.auth.refresh(refreshToken), res);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth(REFRESH_COOKIE)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiResponse({ status: HttpStatus.OK, type: UserResponseDto })
  me(@CurrentUser() user: AuthUser): Promise<UserResponseDto> {
    return this.users.getById(user.id).then(UserResponseDto.from);
  }

  private session(session: AuthSession, res: Response): AuthSessionDto {
    this.setRefreshCookie(res, session.refreshToken);
    const dto = new AuthSessionDto();
    dto.accessToken = session.accessToken;
    dto.user = UserResponseDto.from(session.user);
    return dto;
  }

  private setRefreshCookie(res: Response, token: string): void {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.isProduction,
      path: '/api/auth',
      maxAge: this.config.refreshCookieMaxAgeMs,
    });
  }
}
