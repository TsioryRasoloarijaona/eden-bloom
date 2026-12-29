import {
  MfaService,
  PasswordHasher,
  SignInService,
} from '@nestjs/authentication';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { rendSensible, rolesDe } from '../droits/droits.js';
import type { CodeSociete, Langue } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Activation, Connexion } from './connexion.schemas.js';
import {
  ECHECS_MAX,
  EchecsService,
  FENETRE_MS,
  MESSAGE_ATTENTE,
} from './echecs.service.js';
import { type Etape, etapeDe } from './etape.js';
import { fermerSessions } from './fermer-sessions.js';
import { empreinte } from './jeton.js';
import type { UtilisateurConnecte } from './session-auth.provider.js';
import {
  type DonneesSession,
  StockageAuthentification,
} from './stockage-authentification.js';

const LIEN_REFUSE = 'Lien expiré ou déjà utilisé.';
const CODE_REFUSE = 'Code incorrect ou déjà utilisé.';

@Injectable()
export class ConnexionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mots: PasswordHasher,
    private readonly connexions: SignInService,
    private readonly codes: MfaService,
    private readonly echecs: EchecsService,
    private readonly stockage: StockageAuthentification,
  ) {}

  async connecter(
    { email, motDePasse }: Connexion,
    clesEssai: string[],
  ): Promise<Etape> {
    const compte = await this.prisma.utilisateur.findUnique({
      where: { email },
      include: {
        codeTelephone: true,
        appartenances: {
          select: {
            societe: { select: { code: true } },
            roles: { select: { role: true } },
          },
        },
      },
    });
    // Toujours vérifié, même sans compte : la durée ne révèle rien (R9).
    const bon = await this.mots.verify(motDePasse, compte?.motDePasseHache);
    if (!bon || !compte?.actif) {
      throw new UnauthorizedException('E-mail ou mot de passe incorrect.');
    }
    for (const cle of clesEssai) await this.echecs.retirer(cle);
    const donnees: DonneesSession = { generation: compte.generation };
    const { session } = await this.connexions.signIn(compte.id, {
      method: 'password',
      metadata: { ...donnees },
    });
    return etapeDe(
      {
        // Même règle que SessionAuth.
        sensible:
          compte.sensible || rendSensible(rolesDe(compte.appartenances)),
        codeConfigure: compte.codeTelephone?.confirme ?? false,
      },
      session.mfa,
    );
  }

  /** Six chiffres du téléphone, ou un code de secours. */
  async donnerCode(utilisateurId: string, saisie: string): Promise<Etape> {
    await this.refuserSiTropDEssais(utilisateurId);
    const code = saisie.replace(/\s/g, '');
    const ouverte = await this.connexions.completeMfa(
      /^\d{6}$/.test(code) ? { code } : { recoveryCode: code },
    );
    if (!ouverte) throw new UnauthorizedException(CODE_REFUSE);
    return 'connecte';
  }

  /** R5, R6 : le premier mot de passe comme le remplacement d'un mot de passe oublié. */
  async activer({ jeton, motDePasse }: Activation): Promise<void> {
    const recherche = {
      empreinte: empreinte(jeton),
      expireLe: { gt: new Date() },
      utilisateur: { actif: true },
    };
    const lien = await this.prisma.lienActivation.findFirst({
      where: recherche,
    });
    if (!lien) throw new BadRequestException(LIEN_REFUSE);
    // Lent : hors de la transaction, et jamais pour un jeton inconnu.
    const motDePasseHache = await this.mots.hash(motDePasse);

    const { utilisateurId } = lien;
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id FROM utilisateur WHERE id = ${utilisateurId}::uuid
        FOR NO KEY UPDATE`;
      const { count } = await tx.lienActivation.deleteMany({
        where: recherche,
      });
      if (count === 0) throw new BadRequestException(LIEN_REFUSE);
      await tx.utilisateur.update({
        where: { id: utilisateurId },
        data: { motDePasseHache, modifieParId: utilisateurId },
      });
      await fermerSessions(tx, utilisateurId);
    });
  }

  async deconnecter(): Promise<void> {
    await this.connexions.signOut();
  }

  /** 409 si un code est déjà configuré. */
  async preparerCode({ id, email }: UtilisateurConnecte, sessionId: string) {
    const nouvelle = await this.codes.enroll(id, email);
    // Le stockage a pu garder la clé déjà montrée à cette session.
    const secret = await this.stockage.clePreparee(id, sessionId);
    if (!secret) {
      throw new ConflictException('Le code de ce compte vient de changer.');
    }
    return { secret, uri: nouvelle.uri.replace(nouvelle.secret, secret) };
  }

  async confirmerCode(utilisateurId: string, code: string): Promise<string[]> {
    await this.refuserSiTropDEssais(utilisateurId);
    const bon = await this.connexions.confirmMfa(
      utilisateurId,
      code.replace(/\s/g, ''),
    );
    if (!bon) throw new BadRequestException(CODE_REFUSE);
    return this.codes.generateRecoveryCodes(utilisateurId);
  }

  /** R12. */
  async choisirSociete(
    { societes }: UtilisateurConnecte,
    sessionId: string,
    code: CodeSociete,
  ): Promise<void> {
    const societe = societes.find((s) => s.code === code);
    if (!societe) {
      throw new ForbiddenException('Vous n’appartenez pas à cette société.');
    }
    await this.prisma.session.updateMany({
      where: { id: sessionId },
      data: { societeId: societe.id },
    });
  }

  /** R6. Sans toucher à la version : la fiche ouverte par un administrateur reste valable. */
  async choisirLangue(id: string, langue: Langue): Promise<void> {
    await this.prisma.utilisateur.update({
      where: { id },
      data: { langue, modifieParId: id },
    });
  }

  private async refuserSiTropDEssais(utilisateurId: string): Promise<void> {
    const echecs = await this.echecs.compter(
      utilisateurId,
      FENETRE_MS,
      Date.now(),
    );
    if (echecs >= ECHECS_MAX) throw new ThrottlerException(MESSAGE_ATTENTE);
  }
}
