import { Injectable } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.service.js';

export const ECHECS_MAX = 5;
/** Par adresse réseau, tous e-mails confondus. */
export const ECHECS_ADRESSE_MAX = 50;
export const FENETRE_MS = 15 * 60_000;
export const MESSAGE_ATTENTE =
  'Trop d’essais. Attendez 15 minutes avant de recommencer.';

/**
 * Échecs récents (R9), pour la connexion comme pour le code. Chaque essai est
 * noté avant d'être vérifié, puis retiré s'il réussit : une rafale simultanée
 * ne dépasse pas la limite.
 */
@Injectable()
export class EchecsService implements ThrottlerStorage {
  constructor(private readonly prisma: PrismaService) {}

  /** Appelé par le garde de @nestjs/throttler. */
  async increment(cle: string, fenetreMs: number, limite: number) {
    const total = await this.noter(cle, fenetreMs, Date.now(), limite);
    const secondes = Math.ceil(fenetreMs / 1_000);
    return {
      totalHits: total,
      timeToExpire: secondes,
      isBlocked: total > limite,
      timeToBlockExpire: secondes,
    };
  }

  compter(cle: string, fenetreMs: number, le: number): Promise<number> {
    return this.prisma.echec.count({
      where: { cle, le: { gt: new Date(le - fenetreMs) } },
    });
  }

  /**
   * Note un échec et rend son rang dans la fenêtre. Au-delà de la limite, il
   * n'est pas noté : sinon l'attente ne finirait jamais. Le verrou fait passer
   * les essais simultanés un par un : les premiers seulement sont vérifiés.
   */
  async noter(
    cle: string,
    fenetreMs: number,
    le: number,
    limite = Number.MAX_SAFE_INTEGER,
  ): Promise<number> {
    const [, [{ rang }]] = await this.prisma.$transaction([
      this.prisma
        .$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${cle}, 0))`,
      this.prisma.$queryRaw<{ rang: number }[]>`
        WITH avant AS (
          SELECT count(*) AS total FROM echec
          WHERE cle = ${cle} AND le > ${new Date(le - fenetreMs)}
        ), ajout AS (
          INSERT INTO echec (cle, le)
          SELECT ${cle}, ${new Date(le)} FROM avant WHERE total < ${limite}
        )
        SELECT (total + 1)::int AS rang FROM avant`,
    ]);
    // SKIP LOCKED : deux ménages simultanés ne se bloquent pas.
    await this.prisma.$executeRaw`
      DELETE FROM echec WHERE id IN (
        SELECT id FROM echec WHERE le <= ${new Date(le - FENETRE_MS)}
        FOR UPDATE SKIP LOCKED)`;
    return rang;
  }

  /** Retire l'essai qui vient de réussir. Les échecs d'avant restent comptés. */
  async retirer(cle: string): Promise<void> {
    await this.prisma.$executeRaw`
      DELETE FROM echec WHERE id = (
        SELECT id FROM echec WHERE cle = ${cle}
        ORDER BY id DESC LIMIT 1 FOR UPDATE SKIP LOCKED)`;
  }
}
