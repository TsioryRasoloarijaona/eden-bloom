import { once } from 'node:events';
import { createServer, type AddressInfo, type Socket } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { creerApp, portLibre } from './outils.js';

const URL_BASE_DE_TEST = process.env.DATABASE_URL!;

/** Refuse toute fuite d'adresse, d'utilisateur ou de message technique. */
function verifierSansFuite(reponse: request.Response, port: number) {
  const visible = JSON.stringify(reponse.headers) + reponse.text;
  for (const secret of [
    'agent_fictif',
    'motdepasse-fictif',
    'base_fictive_test',
    '127.0.0.1',
    String(port),
  ]) {
    expect(visible).not.toContain(secret);
  }
  expect(visible).not.toMatch(
    /ECONN|prisma|postgres|timeout|timed out|stack|node_modules/i,
  );
}

describe('GET /health', () => {
  let app: INestApplication<App> | undefined;

  afterEach(async () => {
    await app?.close();
    app = undefined;
    process.env.DATABASE_URL = URL_BASE_DE_TEST;
    delete process.env.WEB_ORIGIN;
  });

  it('R3 - la suite tourne sur une base dont le nom finit par _test', async () => {
    app = await creerApp();
    const { PrismaService } = await import('../src/prisma/prisma.service.js');
    const [{ nom }] = await app.get(PrismaService).$queryRaw<
      { nom: string }[]
    >`SELECT current_database()::text AS nom`;
    expect(nom).toMatch(/_test$/);
  });

  it('R4 - répond 200 sans connexion quand la base répond', async () => {
    app = await creerApp();
    const reponse = await request(app.getHttpServer())
      .get('/health')
      .expect(200);
    expect(reponse.body).toEqual({ statut: 'ok', base: 'ok' });
  });

  it('R4 - répond 503 sans détail quand le port de la base est fermé', async () => {
    const port = await portLibre();
    app = await creerApp({
      DATABASE_URL: `postgresql://agent_fictif:motdepasse-fictif@127.0.0.1:${port}/base_fictive_test`,
    });
    const reponse = await request(app.getHttpServer())
      .get('/health')
      .expect(503);
    expect(reponse.body).toMatchObject({ base: 'indisponible' });
    verifierSansFuite(reponse, port);
  });

  // Serveur figé ou pare-feu : la connexion s'ouvre, puis plus rien.
  it('R4 - répond 503 en moins de 10 s quand la base ne répond jamais', async () => {
    const connexions: Socket[] = [];
    const muet = createServer((c) => {
      c.on('error', () => {});
      connexions.push(c);
    }).listen(0, '127.0.0.1');
    await once(muet, 'listening');
    const { port } = muet.address() as AddressInfo;
    try {
      app = await creerApp({
        DATABASE_URL: `postgresql://agent_fictif:motdepasse-fictif@127.0.0.1:${port}/base_fictive_test`,
      });
      const reponse = await request(app.getHttpServer())
        .get('/health')
        .timeout(10_000)
        .expect(503);
      expect(reponse.body).toMatchObject({ base: 'indisponible' });
      verifierSansFuite(reponse, port);
    } finally {
      connexions.forEach((c) => c.destroy());
      muet.close();
    }
  });

  it('la route d’exemple « Hello World! » a disparu', async () => {
    app = await creerApp();
    await request(app.getHttpServer()).get('/').expect(404);
  });

  it.each([
    ['par défaut', {}, 'http://localhost:5180'],
    [
      'réglée',
      { WEB_ORIGIN: 'http://web.exemple.test' },
      'http://web.exemple.test',
    ],
  ])('n’accepte que l’origine WEB_ORIGIN (%s)', async (_cas, env, origine) => {
    app = await creerApp(env);
    const lire = async (origin: string) =>
      (await request(app!.getHttpServer()).get('/health').set('Origin', origin))
        .headers['access-control-allow-origin'];

    expect(await lire(origine)).toBe(origine);
    expect(['*', 'http://autre.exemple.test']).not.toContain(
      await lire('http://autre.exemple.test'),
    );
  });
});
