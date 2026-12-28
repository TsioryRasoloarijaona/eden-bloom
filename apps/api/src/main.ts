import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { lireConfig } from './config.js';
import { configurerApp } from './configurer-app.js';

const { port } = lireConfig(process.env);
const app = await NestFactory.create(AppModule);
configurerApp(app);
await app.listen(port);
