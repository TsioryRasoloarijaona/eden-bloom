import {
  AuthenticationStorage,
  type MfaStore,
  type SessionRecord,
  type SessionStore,
  type TotpRecord,
} from '@nestjs/authentication';
import { ConflictException, Injectable } from '@nestjs/common';
import type { Session } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EchecsService } from './echecs.service.js';

/** Ce que nos sessions gardent en plus de celles du paquet. */
export interface DonneesSession {
  /** Génération du compte quand le mot de passe a été vérifié. */
  generation: number;
  societeId?: string;
}

export const donneesDe = (session: SessionRecord) =>
  session.metadata as unknown as DonneesSession;

/** Sessions, codes du téléphone et codes de secours de @nestjs/authentication, dans PostgreSQL. */
@Injectable()
export class StockageAuthentification implements SessionStore, MfaStore {
  constructor(
    private readonly prisma: PrismaService,
    private readonly echecs: EchecsService,
    stockage: AuthenticationStorage,
  ) {
    stockage.registerSource({ sessions: this, mfa: this });
  }

  // --- Sessions ---

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const session = await this.prisma.session.findUnique({ where: { id } });
    return session ? versSession(session) : undefined;
  }

  async createSession(session: SessionRecord): Promise<void> {
    const { generation, societeId } = donneesDe(session);
    await this.prisma.session.create({
      data: {
        id: session.id,
        utilisateurId: session.userId,
        creeeLe: session.createdAt,
        expireLe: session.expiresAt,
        derniereActiviteLe: session.lastActiveAt,
        mfa: session.mfa,
        generation,
        societeId,
      },
    });
    // SKIP LOCKED : deux ménages simultanés ne se bloquent pas.
    await this.prisma.$executeRaw`
      DELETE FROM session WHERE id IN (
        SELECT id FROM session WHERE expire_le <= ${session.lastActiveAt}
        FOR UPDATE SKIP LOCKED)`;
  }

  async touchSession(id: string, le: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id, derniereActiviteLe: { lt: le } },
      data: { derniereActiviteLe: le },
    });
  }

  async deleteSession(id: string): Promise<boolean> {
    const { count } = await this.prisma.session.deleteMany({ where: { id } });
    return count === 1;
  }

  async listUserSessions(utilisateurId: string): Promise<SessionRecord[]> {
    const sessions = await this.prisma.session.findMany({
      where: { utilisateurId },
    });
    return sessions.map(versSession);
  }

  async deleteUserSessions(utilisateurId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { utilisateurId } });
  }

  // --- Code du téléphone ---

  async getTotp(utilisateurId: string): Promise<TotpRecord | undefined> {
    const code = await this.prisma.codeTelephone.findUnique({
      where: { utilisateurId },
    });
    return code
      ? {
          secret: code.secret,
          confirmed: code.confirme,
          lastUsedStep: code.dernierPas ?? undefined,
        }
      : undefined;
  }

  /**
   * Une préparation n'écrase jamais un code confirmé entre-temps, et une
   * confirmation ne ressuscite pas un code réinitialisé entre-temps.
   */
  async saveTotp(
    utilisateurId: string,
    code: TotpRecord | null,
  ): Promise<void> {
    if (!code) {
      await this.prisma.codeTelephone.deleteMany({ where: { utilisateurId } });
      return;
    }
    const pas = code.lastUsedStep ?? null;
    const lignes = code.confirmed
      ? await this.prisma.$executeRaw`
          UPDATE code_telephone
          SET secret = ${code.secret}, confirme = true,
              dernier_pas = GREATEST(dernier_pas, ${pas}::int)
          WHERE utilisateur_id = ${utilisateurId}::uuid`
      : await this.prisma.$executeRaw`
          INSERT INTO code_telephone AS c (utilisateur_id, secret, confirme, dernier_pas)
          VALUES (${utilisateurId}::uuid, ${code.secret}, false, ${pas}::int)
          ON CONFLICT (utilisateur_id) DO UPDATE
          SET secret = EXCLUDED.secret,
              dernier_pas = GREATEST(c.dernier_pas, EXCLUDED.dernier_pas)
          WHERE NOT c.confirme`;
    if (lignes === 0) {
      throw new ConflictException('Le code de ce compte vient de changer.');
    }
  }

  async claimTotpStep(utilisateurId: string, pas: number): Promise<boolean> {
    const { count } = await this.prisma.codeTelephone.updateMany({
      where: {
        utilisateurId,
        OR: [{ dernierPas: null }, { dernierPas: { lt: pas } }],
      },
      data: { dernierPas: pas },
    });
    return count === 1;
  }

  // --- Codes de secours ---

  async saveRecoveryCodes(
    utilisateurId: string,
    empreintes: string[],
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.codeSecours.deleteMany({ where: { utilisateurId } }),
      this.prisma.codeSecours.createMany({
        data: empreintes.map((empreinte) => ({ utilisateurId, empreinte })),
      }),
    ]);
  }

  async consumeRecoveryCode(
    utilisateurId: string,
    empreinte: string,
  ): Promise<boolean> {
    const { count } = await this.prisma.codeSecours.deleteMany({
      where: { utilisateurId, empreinte },
    });
    return count === 1;
  }

  countRecoveryCodes(utilisateurId: string): Promise<number> {
    return this.prisma.codeSecours.count({ where: { utilisateurId } });
  }

  // --- Échecs ---

  recordMfaFailure(utilisateurId: string, fenetreMs: number, le: number) {
    return this.echecs.noter(utilisateurId, fenetreMs, le);
  }

  countMfaFailures(utilisateurId: string, fenetreMs: number, le: number) {
    return this.echecs.compter(utilisateurId, fenetreMs, le);
  }

  clearMfaFailures(utilisateurId: string) {
    return this.echecs.oublier(utilisateurId);
  }
}

function versSession(session: Session): SessionRecord {
  const donnees: DonneesSession = {
    generation: session.generation,
    societeId: session.societeId ?? undefined,
  };
  return {
    id: session.id,
    userId: session.utilisateurId,
    createdAt: session.creeeLe,
    expiresAt: session.expireLe,
    lastActiveAt: session.derniereActiviteLe,
    mfa: session.mfa ?? undefined,
    metadata: { ...donnees },
  };
}
