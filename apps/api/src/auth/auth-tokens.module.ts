import { Global, Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfig } from '../config/app-config.js';
import { ACCESS_JWT, REFRESH_JWT } from './auth.service.js';

/** Key-separated JWT services for access and refresh tokens, shared app-wide. */
@Global()
@Module({
  providers: [
    {
      provide: ACCESS_JWT,
      inject: [AppConfig],
      useFactory: (config: AppConfig): JwtService =>
        new JwtService({ secret: config.accessSecret, signOptions: { expiresIn: config.accessTtl } }),
    },
    {
      provide: REFRESH_JWT,
      inject: [AppConfig],
      useFactory: (config: AppConfig): JwtService =>
        new JwtService({ secret: config.refreshSecret, signOptions: { expiresIn: config.refreshTtl } }),
    },
  ],
  exports: [ACCESS_JWT, REFRESH_JWT],
})
export class AuthTokensModule {}
