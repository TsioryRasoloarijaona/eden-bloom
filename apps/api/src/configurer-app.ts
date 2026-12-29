import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { lireConfig } from './config.js';

/** Réglages communs à main.ts et aux tests. */
export function configurerApp(app: INestApplication): void {
  // La limite d'essais compte par adresse réseau : derrière Caddy, c'est la
  // sienne qu'on verrait. On ne croit que les relais d'un réseau privé.
  (app as NestExpressApplication).set('trust proxy', [
    'loopback',
    'uniquelocal',
  ]);
  app.enableCors({
    origin: lireConfig(process.env).webOrigin,
    credentials: true, // cookie de session
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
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
