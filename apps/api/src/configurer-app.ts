import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { lireConfig } from './config.js';

/** Réglages communs à main.ts et aux tests. */
export function configurerApp(app: INestApplication): void {
  const { webOrigin, proxyDeConfiance } = lireConfig(process.env);
  // R9 compte par adresse réseau : X-Forwarded-For n'est cru que s'il vient du
  // relais déclaré, sinon n'importe qui changerait d'adresse à chaque essai.
  (app as NestExpressApplication).set('trust proxy', proxyDeConfiance ?? false);
  app.enableCors({
    origin: webOrigin,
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
