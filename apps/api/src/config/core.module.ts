import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppConfig } from './app-config.js';
import { envSchema } from './env.js';

/** Loads and validates the environment once; exposes the typed `AppConfig`. */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: envSchema,
    }),
  ],
  providers: [AppConfig],
  exports: [AppConfig],
})
export class CoreModule {}
