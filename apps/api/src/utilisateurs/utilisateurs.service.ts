import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { lireConfig } from '../config.js';
import { fermerSessions } from '../connexion/fermer-sessions.js';
import { empreinte, nouveauJeton } from '../connexion/jeton.js';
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
    select: { societe: { select: { code: true } } },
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
    { societes, ...champs }: Creation,
    auteurId: string | null,
  ): Promise<Lien & { utilisateur: FicheUtilisateur }> {
    return refuserEmailPris(() =>
      this.prisma.$transaction(async (tx) => {
        const { id } = await tx.utilisateur.create({
          data: {
            ...champs,
            sensible: champs.sensible || champs.administrateur, // R7
            creeParId: auteurId,
            modifieParId: auteurId,
          },
        });
        await this.rattacher(tx, id, societes, auteurId);
        const lien = await this.creerLien(tx, id);
        return { utilisateur: await this.fiche(tx, id), ...lien };
      }),
    );
  }

  async modifier(
    id: string,
    { version, societes, ...champs }: Modification,
    auteurId: string,
  ): Promise<FicheUtilisateur> {
    return refuserEmailPris(() =>
      this.prisma.$transaction(async (tx) => {
        // R13 : verrouille ce compte et tous les administrateurs, dans le même
        // ordre partout. Deux modifications simultanées passent l'une après l'autre.
        await tx.$queryRaw`
          SELECT id FROM utilisateur
          WHERE id = ${id}::uuid OR (administrateur AND actif)
          ORDER BY id FOR NO KEY UPDATE`;
        const avant = await tx.utilisateur.findUnique({ where: { id } });
        if (!avant) throw new NotFoundException('Compte introuvable.');
        if (avant.version !== version) {
          throw new ConflictException(
            'Ce compte a été modifié entre-temps. Rechargez la fiche.',
          );
        }
        const actif = champs.actif ?? avant.actif;
        const administrateur = champs.administrateur ?? avant.administrateur;
        const sensible = champs.sensible ?? avant.sensible;
        if (!(actif && administrateur)) await this.garderUnAdmin(tx, id);

        await tx.utilisateur.update({
          where: { id },
          data: {
            ...champs,
            sensible: sensible || administrateur, // R7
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
        if (avant.actif && !actif) {
          await fermerSessions(tx, id); // R10
          await tx.lienActivation.deleteMany({ where: { utilisateurId: id } });
        }
        return this.fiche(tx, id);
      }),
    );
  }

  async nouveauLien(id: string): Promise<Lien> {
    return this.prisma.$transaction(async (tx) => {
      await this.fiche(tx, id); // 404
      return this.creerLien(tx, id);
    });
  }

  async reinitialiserCode(id: string, auteurId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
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
  };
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
