import { Socket } from 'node:net';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { lireConfig } from '../config.js';
import { PrismaClient } from '../generated/prisma/client.js';

// PostgreSQL annule lui-même une requête trop longue, puis on coupe une
// connexion restée muette. Garder SILENCE_MAX_MS au-dessus de REQUETE_MAX_MS.
const REQUETE_MAX_MS = 60_000;
const SILENCE_MAX_MS = 65_000;

/**
 * Coupe la connexion si rien n'y passe : le pool la jette alors, même en pleine
 * transaction. query_timeout ne suffit pas : le ROLLBACK ne part jamais et la
 * connexion revient au pool avec sa transaction encore ouverte.
 */
function couperSiMuette(client: object) {
  const { stream } = (client as { connection: { stream: Socket } }).connection;
  stream.setTimeout(SILENCE_MAX_MS, () => stream.destroy());
}

// La connexion s'ouvre à la première requête : l'API démarre même sans base.
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({
      // Une erreur Prisma ne doit pas recopier les valeurs reçues dans un journal.
      errorFormat: 'minimal',
      adapter: new PrismaPg({
        connectionString: lireConfig(process.env).databaseUrl,
        // Sans délai, pg attendrait sans fin un serveur muet.
        connectionTimeoutMillis: 5_000,
        statement_timeout: REQUETE_MAX_MS,
        onConnect: couperSiMuette,
      }),
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
