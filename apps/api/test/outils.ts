import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer, type AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types.js';

export const DOSSIER_API = fileURLToPath(new URL('..', import.meta.url));

/** Lance Prisma sans passer par un shell. */
export function prisma(args: string[], env: Record<string, string>) {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    ['node_modules/prisma/build/index.js', ...args],
    {
      cwd: DOSSIER_API,
      env: { ...process.env, ...env },
      encoding: 'utf8',
    },
  );
  return { code: status, sortie: stdout + stderr };
}

/**
 * L'application réelle, réglée comme dans main.ts. Les modules sont rechargés :
 * la configuration peut être lue dès l'import d'AppModule.
 */
export async function creerApp(
  env: Record<string, string> = {},
): Promise<INestApplication<App>> {
  Object.assign(process.env, env);
  vi.resetModules();
  const { AppModule } = await import('../src/app.module.js');
  const { configurerApp } = await import('../src/configurer-app.js');
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication<INestApplication<App>>();
  await configurerApp(app);
  await app.init();
  return app;
}

/** Un port libre, donc fermé tant que personne ne l'ouvre. */
export async function portLibre(): Promise<number> {
  const serveur = createServer().listen(0, '127.0.0.1');
  await once(serveur, 'listening');
  const { port } = serveur.address() as AddressInfo;
  serveur.close();
  await once(serveur, 'close');
  return port;
}
