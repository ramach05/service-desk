import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { JwtSignOptions } from '@nestjs/jwt';

import { durationToSeconds } from '../common/duration.js';
import type { Env } from './env.js';

type TokenTtl = NonNullable<JwtSignOptions['expiresIn']>;

/** Typed accessor over the validated environment. */
@Injectable()
export class AppConfig {
  constructor(private readonly config: ConfigService) {}

  get env(): Env['NODE_ENV'] {
    return this.config.getOrThrow<Env['NODE_ENV']>('NODE_ENV');
  }

  get isProduction(): boolean {
    return this.env === 'production';
  }

  get port(): number {
    return this.config.getOrThrow<Env['PORT']>('PORT');
  }

  get databaseUrl(): string {
    return this.config.getOrThrow<Env['DATABASE_URL']>('DATABASE_URL');
  }

  get redisUrl(): string {
    return this.config.getOrThrow<Env['REDIS_URL']>('REDIS_URL');
  }

  get corsOrigin(): string {
    return this.config.getOrThrow<Env['CORS_ORIGIN']>('CORS_ORIGIN');
  }

  get accessSecret(): string {
    return this.config.getOrThrow<Env['JWT_ACCESS_SECRET']>('JWT_ACCESS_SECRET');
  }

  get refreshSecret(): string {
    return this.config.getOrThrow<Env['JWT_REFRESH_SECRET']>('JWT_REFRESH_SECRET');
  }

  get accessTtl(): TokenTtl {
    return this.config.getOrThrow<TokenTtl>('JWT_ACCESS_TTL');
  }

  get refreshTtl(): TokenTtl {
    return this.config.getOrThrow<TokenTtl>('JWT_REFRESH_TTL');
  }

  /** Lifetime of the refresh cookie in milliseconds, matching `JWT_REFRESH_TTL`. */
  get refreshCookieMaxAgeMs(): number {
    return durationToSeconds(this.config.getOrThrow<string>('JWT_REFRESH_TTL')) * 1000;
  }
}

export const APP_CONFIG = 'APP_CONFIG';
