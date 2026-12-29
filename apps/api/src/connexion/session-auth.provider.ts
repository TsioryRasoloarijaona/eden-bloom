import {
  AuthenticationRegistry,
  type AuthenticationResult,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { type ExecutionContext, Injectable } from '@nestjs/common';
import type { CodeSociete } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { type Etape, etapeDe } from './etape.js';
import { donneesDe } from './stockage-authentification.js';

type Societe = { id: string; code: CodeSociete; nom: string };

/** La personne connectée, relue en base à chaque requête. */
export interface UtilisateurConnecte {
  id: string;
  email: string;
  nom: string;
  administrateur: boolean;
  sensible: boolean;
  etape: Etape;
  societes: Societe[];
  societeActive: Societe | null;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: UtilisateurConnecte;
    session: SessionRecord;
  }
}

@Injectable()
export class SessionAuth extends SessionCookieProvider<UtilisateurConnecte> {
  constructor(
    private readonly prisma: PrismaService,
    registre: AuthenticationRegistry,
  ) {
    super();
    registre.registerProvider(this);
  }

  async validate(session: SessionRecord): Promise<UtilisateurConnecte | null> {
    const compte = await this.prisma.utilisateur.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        nom: true,
        actif: true,
        administrateur: true,
        sensible: true,
        generation: true,
        codeTelephone: { select: { confirme: true } },
        appartenances: {
          select: { societe: { select: { id: true, code: true, nom: true } } },
          orderBy: { societe: { code: 'asc' } },
        },
      },
    });
    const { generation, societeId } = donneesDe(session);
    if (!compte?.actif || compte.generation !== generation) return null;

    const { id, email, nom, administrateur, sensible } = compte;
    const codeConfigure = compte.codeTelephone?.confirme ?? false;
    const societes = compte.appartenances.map(({ societe }) => societe);
    return {
      id,
      email,
      nom,
      administrateur,
      sensible,
      etape: etapeDe({ sensible, codeConfigure }, session.mfa),
      societes,
      // R12 : relue à chaque fois, une société retirée n'est plus active.
      societeActive:
        societes.length === 1
          ? societes[0]
          : (societes.find((s) => s.id === societeId) ?? null),
    };
  }

  /** Une session ouverte avant la configuration du code doit aussi le donner. */
  override async authenticate(
    contexte: ExecutionContext,
  ): Promise<AuthenticationResult<UtilisateurConnecte> | null> {
    const resultat = await super.authenticate(contexte);
    return resultat?.user.etape === 'code'
      ? { ...resultat, mfa: 'pending' }
      : resultat;
  }
}
