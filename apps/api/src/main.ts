import 'reflect-metadata';

import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module.js';
import { AppConfig } from './config/app-config.js';
import { setupOpenApi } from './openapi.js';
import { WsIoAdapter } from './realtime/ws-adapter.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  const config = app.get(AppConfig);

  app.use(cookieParser());
  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.corsOrigin, credentials: true });
  app.useWebSocketAdapter(new WsIoAdapter(app, config.corsOrigin));
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  setupOpenApi(app);

  await app.listen(config.port);
  new Logger('Bootstrap').log(`api on http://localhost:${config.port}/api, docs on /docs`);
}

void bootstrap();
