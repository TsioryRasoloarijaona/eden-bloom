import { setTimeout } from 'node:timers/promises';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const DELAI_MS = 5_000;

@Injectable()
export class SanteService {
  private readonly logger = new Logger(SanteService.name);

  constructor(private readonly prisma: PrismaService) {}

  async baseRepond(): Promise<boolean> {
    try {
      // La course couvre aussi une connexion déjà ouverte qui se tait.
      const repond = await Promise.race([
        this.prisma.$queryRaw`SELECT 1`.then(() => true),
        setTimeout(DELAI_MS, false, { ref: false }),
      ]);
      if (repond) return true;
    } catch {
      // L'erreur peut contenir l'adresse de la base : on ne la journalise pas.
    }
    this.logger.warn('Base de données injoignable');
    return false;
  }
}
