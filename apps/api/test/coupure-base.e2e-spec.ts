import { once } from 'node:events';
import { createServer, Socket, type AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { creerApp } from './outils.js';

const PLACES = 10; // taille du pool pg par défaut
const ACCELERATION = 30;

function message(type: string, corps = Buffer.alloc(0)) {
  const entete = Buffer.alloc(5);
  entete.write(type);
  entete.writeInt32BE(corps.length + 4, 1);
  return Buffer.concat([entete, corps]);
}
const PRET = message('Z', Buffer.from('I'));
const FINI = message('C', Buffer.from('SELECT 0\0'));
const REPONSES: Record<string, Buffer> = {
  Q: Buffer.concat([FINI, PRET]),
  P: message('1'),
  B: message('2'),
  D: message('n'),
  E: FINI,
  S: PRET,
};

/** Faux PostgreSQL : couper() rend muettes, sans les fermer, les connexions ouvertes. */
async function fauxPostgres() {
  const ouvertes = new Set<Socket>();
  const muettes = new Set<Socket>();
  const serveur = createServer((c) => {
    let accueilli = false;
    let recu = Buffer.alloc(0);
    ouvertes.add(c);
    c.on('error', () => {});
    c.on('close', () => ouvertes.delete(c));
    c.on('data', (morceau) => {
      if (muettes.has(c)) return;
      if (!accueilli) {
        accueilli = true;
        c.write(Buffer.concat([message('R', Buffer.alloc(4)), PRET]));
        return;
      }
      recu = Buffer.concat([recu, morceau]);
      while (recu.length >= 5 && recu.length > recu.readInt32BE(1)) {
        const reponse = REPONSES[String.fromCharCode(recu[0])];
        recu = recu.subarray(recu.readInt32BE(1) + 1);
        if (reponse) c.write(reponse);
      }
    });
  }).listen(0, '127.0.0.1');
  await once(serveur, 'listening');
  return {
    port: (serveur.address() as AddressInfo).port,
    muettes,
    couper: () => ouvertes.forEach((c) => muettes.add(c)),
    fermer: () => {
      ouvertes.forEach((c) => c.destroy());
      serveur.close();
    },
  };
}

/** Raccourcit les délais longs : le test ne dépend pas de leur valeur exacte. */
function accelererLesDelaisLongs() {
  const raccourcir = (ms = 0) => (ms > 10_000 ? ms / ACCELERATION : ms);
  const minuteur = globalThis.setTimeout;
  vi.spyOn(globalThis, 'setTimeout').mockImplementation(((
    suite: () => void,
    ms?: number,
    ...args: []
  ) => minuteur(suite, raccourcir(ms), ...args)) as typeof setTimeout);
  // oxlint-disable-next-line typescript/unbound-method -- rappelée avec call()
  const minuteurSocket = Socket.prototype.setTimeout;
  vi.spyOn(Socket.prototype, 'setTimeout').mockImplementation(function (
    this: Socket,
    ms,
    suite,
  ) {
    return minuteurSocket.call(this, raccourcir(ms), suite);
  });
}

describe('R4 - la base revient après une coupure silencieuse', () => {
  const adresseInitiale = process.env.DATABASE_URL!;
  let app: INestApplication<App>;
  let base: Awaited<ReturnType<typeof fauxPostgres>>;

  beforeEach(async () => {
    accelererLesDelaisLongs();
    base = await fauxPostgres();
    app = await creerApp({
      DATABASE_URL: `postgresql://agent_fictif@127.0.0.1:${base.port}/base_fictive_test`,
    });
  });

  afterEach(async () => {
    base.fermer();
    await app.close();
    vi.restoreAllMocks();
    process.env.DATABASE_URL = adresseInitiale;
  });

  it.each(['requêtes', 'transactions'])(
    'libère toutes les places tenues par des %s muettes',
    async (genre) => {
      const { PrismaService } = await import('../src/prisma/prisma.service.js');
      const prisma = app.get(PrismaService);
      const requete = () => prisma.$queryRaw`SELECT 1`;

      let ouvertes = 0;
      let toutesOuvertes!: () => void;
      const attente = new Promise<void>((r) => (toutesOuvertes = r));
      const enTransaction = () =>
        prisma.$transaction(async (tx) => {
          if (++ouvertes === PLACES) toutesOuvertes();
          await attente;
          base.couper();
          await tx.$queryRaw`SELECT 1`;
        });

      let bloquees: Promise<unknown>[];
      if (genre === 'transactions') {
        bloquees = Array.from({ length: PLACES }, enTransaction);
      } else {
        await Promise.all(Array.from({ length: PLACES }, requete));
        base.couper();
        bloquees = Array.from({ length: PLACES }, requete);
      }
      const echecs = Promise.allSettled(bloquees);
      await vi.waitFor(() => expect(base.muettes.size).toBe(PLACES));

      // Détruites, jamais rendues au pool : une transaction y serait encore ouverte.
      await echecs;
      await vi.waitFor(
        () => expect([...base.muettes].every((c) => c.destroyed)).toBe(true),
        { timeout: 500 },
      );
      // Les nouvelles connexions répondent : la base est revenue.
      await vi.waitFor(
        () => request(app.getHttpServer()).get('/health').expect(200),
        { timeout: 25_000, interval: 200 },
      );
      await Promise.all(Array.from({ length: PLACES }, requete));
    },
  );
});
