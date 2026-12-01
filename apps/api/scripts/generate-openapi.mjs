import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';

// Loads the compiled output because decorator metadata needs tsc; run after
// `pnpm --filter @service-desk/api build` (the root `codegen` script chains it).
const apiRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const { AppModule } = await import(new URL('../dist/app.module.js', import.meta.url));
const { swaggerOptions } = await import(new URL('../dist/openapi.js', import.meta.url));

const app = await NestFactory.create(AppModule, { logger: ["error", "warn"] }).catch((error) => {
  console.error('BOOT FAILED', error);
  process.exit(1);
});
app.setGlobalPrefix('api');
await app.init();
const document = SwaggerModule.createDocument(app, swaggerOptions);
writeFileSync(join(apiRoot, 'openapi.json'), `${JSON.stringify(document, null, 2)}\n`);
await app.close();

// BullMQ keeps socket/retry handles alive without a Redis server; the file is
// already flushed, so exit explicitly instead of idling until the timer drains.
process.exit(0);
