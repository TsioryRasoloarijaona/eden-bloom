import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { lireConfig } from '../config.js';
import { PrismaClient } from '../generated/prisma/client.js';

// La connexion s'ouvre à la première requête : l'API démarre même sans base.
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({
      adapter: new PrismaPg({
        connectionString: lireConfig(process.env).databaseUrl,
        // Sans délai, pg attendrait sans fin un serveur muet.
        connectionTimeoutMillis: 5_000,
      }),
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
