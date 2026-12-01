import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { compare, hash } from 'bcryptjs';

import type { LoginInput, RegisterInput } from '@service-desk/shared';

import type { UserView } from '../users/user.model.js';
import { toUserView, type UserRecord } from '../users/user.model.js';
import { UsersService } from '../users/users.service.js';
import type { JwtPayload } from './auth-types.js';

export const ACCESS_JWT = 'ACCESS_JWT';
export const REFRESH_JWT = 'REFRESH_JWT';

const BCRYPT_ROUNDS = 10;

/** Tokens plus the profile they belong to. */
export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: UserView;
}

/** Register, login and refresh-token rotation on top of two key-separated JWT services. */
@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    @Inject(ACCESS_JWT) private readonly accessJwt: JwtService,
    @Inject(REFRESH_JWT) private readonly refreshJwt: JwtService,
  ) {}

  async register(input: RegisterInput): Promise<AuthSession> {
    const email = input.email.toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new ConflictException('Email is already registered');
    }
    const user = await this.users.create({
      email,
      name: input.name,
      passwordHash: await hash(input.password, BCRYPT_ROUNDS),
      role: Role.requester,
    });
    return this.session(user);
  }

  async login(input: LoginInput): Promise<AuthSession> {
    const user = await this.users.findByEmail(input.email.toLowerCase());
    if (!user || !(await compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.session(user);
  }

  /** Validates the refresh cookie payload and issues a fresh token pair. */
  async refresh(refreshToken: string): Promise<AuthSession> {
    const payload = await this.verifyRefresh(refreshToken);
    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Account no longer exists');
    return this.session(user);
  }

  async me(userId: number): Promise<UserView> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('Account no longer exists');
    return toUserView(user);
  }

  async verifyRefresh(token: string): Promise<JwtPayload> {
    let payload: JwtPayload;
    try {
      payload = await this.refreshJwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (payload.typ !== 'refresh') throw new UnauthorizedException('Invalid refresh token');
    return payload;
  }

  private async session(user: UserRecord): Promise<AuthSession> {
    const claims = { sub: user.id, email: user.email, name: user.name, role: user.role };
    const [accessToken, refreshToken] = await Promise.all([
      this.accessJwt.signAsync({ ...claims, typ: 'access' satisfies JwtPayload['typ'] }),
      this.refreshJwt.signAsync({ ...claims, typ: 'refresh' satisfies JwtPayload['typ'] }),
    ]);
    return { accessToken, refreshToken, user: toUserView(user) };
  }
}
