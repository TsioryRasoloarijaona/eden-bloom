import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { lireConfig } from '../config.js';
import { fermerSessions } from '../connexion/fermer-sessions.js';
import { empreinte, nouveauJeton } from '../connexion/jeton.js';
import {
  type RoleDansSociete,
  rendSensible,
  rolesDe,
} from '../droits/droits.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  Creation,
  FicheUtilisateur,
  Lien,
  Modification,
} from './utilisateurs.schemas.js';

const LIEN_VALABLE_MS = 24 * 60 * 60_000; // R5

const CHAMPS = {
  id: true,
  email: true,
  nom: true,
  actif: true,
  administrateur: true,
  sensible: true,
  version: true,
  codeTelephone: { select: { confirme: true } },
  appartenances: {
    select: {
      societe: { select: { code: true } },
      roles: { select: { role: true }, orderBy: { role: 'asc' } },
    },
    orderBy: { societe: { code: 'asc' } },
  },
} satisfies Prisma.UtilisateurSelect;

@Injectable()
export class UtilisateursService {
  private readonly webOrigin = lireConfig(process.env).webOrigin;

  constructor(private readonly prisma: PrismaService) {}

  async lister(): Promise<FicheUtilisateur[]> {
    const comptes = await this.prisma.utilisateur.findMany({
      select: CHAMPS,
      orderBy: [{ nom: 'asc' }, { email: 'asc' }],
    });
    return comptes.map(versFiche);
  }

  async lire(id: string): Promise<FicheUtilisateur> {
    return this.fiche(this.prisma, id);
  }

  /** auteurId est absent pour la commande admin:creer. */
  async creer(
    { societes, roles = [], ...champs }: Creation,
    auteurId: string | null,
  ): Promise<Lien & { utilisateur: FicheUtilisateur }> {
    refuserSocieteAbsente(roles, societes);
    return refuserEmailPris(() =>
      this.prisma.$transaction(async (tx) => {
        if (auteurId) await this.verrouiller(tx, auteurId);
        const { id } = await tx.utilisateur.create({
          data: {
            ...champs,
            sensible:
              champs.sensible || champs.administrateur || rendSensible(roles),
            creeParId: auteurId,
            modifieParId: auteurId,
          },
        });
        await this.rattacher(tx, id, societes, auteurId);
        await this.attribuer(tx, id, roles, auteurId);
        const lien = await this.creerLien(tx, id);
        return { utilisateur: await this.fiche(tx, id), ...lien };
      }),
    );
  }

  async modifier(
    id: string,
    { version, societes, roles, ...champs }: Modification,
    auteurId: string,
  ): Promise<FicheUtilisateur> {
    return refuserEmailPris(() =>
      this.prisma.$transaction(async (tx) => {
        await this.verrouiller(tx, auteurId, id);
        const avant = await this.fiche(tx, id); // 404
        if (avant.version !== version) {
          throw new ConflictException(
            'Ce compte a été modifié entre-temps. Rechargez la fiche.',
          );
        }
        const actif = champs.actif ?? avant.actif;
        const administrateur = champs.administrateur ?? avant.administrateur;
        const sensible = champs.sensible ?? avant.sensible;
        const societesApres = societes ?? avant.societes;
        const rolesApres = roles ?? rolesGardes(avant.roles, societesApres);
        refuserSocieteAbsente(rolesApres, societesApres);
        if (!(actif && administrateur)) await this.garderUnAdmin(tx, id);

        await tx.utilisateur.update({
          where: { id },
          data: {
            ...champs,
            sensible: sensible || administrateur || rendSensible(rolesApres),
            version: { increment: 1 },
            modifieParId: auteurId,
          },
        });
        if (societes) {
          await tx.appartenance.deleteMany({
            where: {
              utilisateurId: id,
              societe: { code: { notIn: societes } },
            },
          });
          await this.rattacher(tx, id, societes, auteurId);
        }
        if (societes || roles) {
          await this.attribuer(tx, id, rolesApres, auteurId);
        }
        if (avant.actif && !actif) {
          await fermerSessions(tx, id); // R10
          await tx.lienActivation.deleteMany({ where: { utilisateurId: id } });
        }
        return this.fiche(tx, id);
      }),
    );
  }

  async nouveauLien(id: string, auteurId: string): Promise<Lien> {
    return this.prisma.$transaction(async (tx) => {
      await this.verrouiller(tx, auteurId, id);
      const { actif } = await this.fiche(tx, id); // 404
      if (!actif) {
        throw new ConflictException('Ce compte est désactivé.');
      }
      return this.creerLien(tx, id);
    });
  }

  async reinitialiserCode(id: string, auteurId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.verrouiller(tx, auteurId, id);
      const { count } = await tx.utilisateur.updateMany({
        where: { id },
        data: { modifieParId: auteurId },
      });
      if (count === 0) throw new NotFoundException('Compte introuvable.');
      await tx.codeTelephone.deleteMany({ where: { utilisateurId: id } });
      await tx.codeSecours.deleteMany({ where: { utilisateurId: id } });
      await tx.echec.deleteMany({ where: { cle: id } });
      await fermerSessions(tx, id);
    });
  }

  /**
   * Avant toute écriture d'administrateur : verrouille l'auteur, le compte visé
   * et tous les administrateurs, dans le même ordre partout. Les écritures
   * simultanées passent l'une après l'autre (R13), et l'auteur est relu : il a
   * pu perdre ses droits depuis le contrôle du garde (R4).
   */
  private async verrouiller(
    tx: Prisma.TransactionClient,
    auteurId: string,
    id: string | null = null,
  ) {
    const comptes = await tx.$queryRaw<{ id: string; permis: boolean }[]>`
      SELECT id::text, (administrateur AND actif) AS permis FROM utilisateur
      WHERE id IN (${auteurId}::uuid, ${id}::uuid) OR (administrateur AND actif)
      ORDER BY utilisateur.id FOR NO KEY UPDATE`;
    if (!comptes.find((compte) => compte.id === auteurId)?.permis) {
      throw new ForbiddenException('Réservé aux administrateurs.');
    }
  }

  /** R13 : les administrateurs sont déjà verrouillés par l'appelant. */
  private async garderUnAdmin(tx: Prisma.TransactionClient, sauf: string) {
    const autres = await tx.utilisateur.count({
      where: {
        id: { not: sauf },
        actif: true,
        administrateur: true,
        motDePasseHache: { not: null },
      },
    });
    if (autres === 0) {
      throw new ConflictException(
        'Il doit rester au moins un administrateur actif et déjà activé.',
      );
    }
  }

  private async rattacher(
    tx: Prisma.TransactionClient,
    utilisateurId: string,
    codes: Creation['societes'],
    auteurId: string | null,
  ) {
    const societes = await tx.societe.findMany({
      where: { code: { in: codes } },
      select: { id: true },
    });
    await tx.appartenance.createMany({
      data: societes.map(({ id: societeId }) => ({
        utilisateurId,
        societeId,
        creeParId: auteurId,
        modifieParId: auteurId,
      })),
      skipDuplicates: true, // celles qui restent
    });
  }

  /** Donne exactement ces rôles ; ceux qui restent gardent leur date et leur auteur. */
  private async attribuer(
    tx: Prisma.TransactionClient,
    utilisateurId: string,
    roles: RoleDansSociete[],
    auteurId: string | null,
  ) {
    const appartenances = await tx.appartenance.findMany({
      where: { utilisateurId },
      select: { id: true, societe: { select: { code: true } } },
    });
    for (const { id: appartenanceId, societe } of appartenances) {
      const voulus = roles
        .filter((r) => r.societe === societe.code)
        .map(({ role }) => role);
      await tx.roleAttribue.deleteMany({
        where: { appartenanceId, role: { notIn: voulus } },
      });
      await tx.roleAttribue.createMany({
        data: voulus.map((role) => ({
          appartenanceId,
          role,
          creeParId: auteurId,
        })),
        skipDuplicates: true, // ceux qui restent
      });
    }
  }

  /** Remplace le lien précédent (R5). Seule l'empreinte du jeton va en base. */
  private async creerLien(
    tx: Prisma.TransactionClient,
    utilisateurId: string,
  ): Promise<Lien> {
    const jeton = nouveauJeton();
    const expireLe = new Date(Date.now() + LIEN_VALABLE_MS);
    const lien = { empreinte: empreinte(jeton), expireLe };
    await tx.lienActivation.upsert({
      where: { utilisateurId },
      create: { utilisateurId, ...lien },
      update: lien,
    });
    return {
      lienActivation: `${this.webOrigin}/activation#jeton=${jeton}`,
      expireLe: expireLe.toISOString(),
    };
  }

  private async fiche(
    tx: Prisma.TransactionClient,
    id: string,
  ): Promise<FicheUtilisateur> {
    const compte = await tx.utilisateur.findUnique({
      where: { id },
      select: CHAMPS,
    });
    if (!compte) throw new NotFoundException('Compte introuvable.');
    return versFiche(compte);
  }
}

function versFiche({
  codeTelephone,
  appartenances,
  ...compte
}: Prisma.UtilisateurGetPayload<{
  select: typeof CHAMPS;
}>): FicheUtilisateur {
  return {
    ...compte,
    codeConfigure: codeTelephone?.confirme ?? false,
    societes: appartenances.map(({ societe }) => societe.code),
    roles: rolesDe(appartenances),
  };
}

/** Une société retirée emporte ses rôles, et la direction avec eux (R3). */
function rolesGardes(
  roles: RoleDansSociete[],
  societes: Creation['societes'],
): RoleDansSociete[] {
  const restants = roles.filter((r) => societes.includes(r.societe));
  return restants.length === roles.length
    ? restants
    : restants.filter(({ role }) => role !== 'direction');
}

function refuserSocieteAbsente(
  roles: RoleDansSociete[],
  societes: Creation['societes'],
) {
  if (roles.some((r) => !societes.includes(r.societe))) {
    throw new BadRequestException(
      'Un rôle vise une société absente du compte.',
    );
  }
}

/** L'unicité vient de la base : une vérification préalable laisserait passer deux créations simultanées. */
async function refuserEmailPris<T>(ecrire: () => Promise<T>): Promise<T> {
  try {
    return await ecrire();
  } catch (erreur) {
    if (
      erreur instanceof Prisma.PrismaClientKnownRequestError &&
      erreur.code === 'P2002'
    ) {
      throw new ConflictException('Cet e-mail est déjà pris.');
    }
    throw erreur;
  }
}
