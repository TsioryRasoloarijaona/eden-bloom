import { Injectable } from '@nestjs/common';
import type { UtilisateurConnecte } from '../connexion/session-auth.provider.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Resultats } from './recherche.schemas.js';

const PAR_SORTE = 10;

/** Sans accent ni majuscule : la lettre et son accent sont séparés, puis l'accent retiré. */
const simplifier = (texte: Prisma.Sql) =>
  Prisma.sql`lower(regexp_replace(normalize(${texte}, NFD), '[\u0300-\u036f]', '', 'g'))`;

@Injectable()
export class RechercheService {
  constructor(private readonly prisma: PrismaService) {}

  /** R8 : une sorte interdite n'est pas cherchée, et rien ne le dit. */
  async chercher(
    { administrateur }: UtilisateurConnecte,
    texte: string,
  ): Promise<Resultats> {
    return administrateur ? this.utilisateurs(texte) : [];
  }

  private async utilisateurs(texte: string): Promise<Resultats> {
    const cherche = simplifier(Prisma.sql`${texte}::text`);
    // strpos et non LIKE : « % » et « _ » sont cherchés tels quels.
    const comptes = await this.prisma.$queryRaw<
      { id: string; nom: string; email: string }[]
    >`
      SELECT id::text, nom, email FROM utilisateur
      WHERE strpos(${simplifier(Prisma.sql`nom`)}, ${cherche}) > 0
         OR strpos(${simplifier(Prisma.sql`email`)}, ${cherche}) > 0
      ORDER BY nom, email LIMIT ${PAR_SORTE}`;
    return comptes.map(({ id, nom, email }) => ({
      sorte: 'utilisateur',
      id,
      titre: nom,
      detail: email,
    }));
  }
}
