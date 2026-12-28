import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { creerContrat } from './configurer-app.js';

// Lancé par packages/client/generer.mjs, sans base ni .env.
const app = await NestFactory.create(AppModule, {
  logger: ['error', 'warn'],
  abortOnError: false,
});
await writeFile(
  process.argv[2],
  `${JSON.stringify(creerContrat(app), null, 2)}\n`,
);
await app.close();
