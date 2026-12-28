import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { lireConfig } from './config.js';

/** Réglages communs à main.ts et aux tests. */
export function configurerApp(app: INestApplication): void {
  app.enableCors({ origin: lireConfig(process.env).webOrigin });
  SwaggerModule.setup('openapi', app, () => creerContrat(app), {
    ui: false,
    raw: ['json'],
    jsonDocumentUrl: 'openapi.json',
  });
}

export function creerContrat(app: INestApplication) {
  return SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('ERP Eden Bloom × Veggie X').build(),
  );
}
