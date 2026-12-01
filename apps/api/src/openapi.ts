import { type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const swaggerOptions = new DocumentBuilder()
  .setTitle('IT Service Desk API')
  .setDescription('Tickets, SLA, realtime events and agent metrics for the service desk portal.')
  .setVersion('1.0.0')
  .addBearerAuth()
  .addCookieAuth('sd_refresh')
  .build();

/** Mounts Swagger UI at /docs and the raw document at /docs-json. */
export function setupOpenApi(app: INestApplication): void {
  const document = SwaggerModule.createDocument(app, swaggerOptions);
  SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'docs-json' });
}
