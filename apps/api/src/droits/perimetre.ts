import type { UtilisateurConnecte } from '../connexion/session-auth.provider.js';
import type { CodeSociete } from '../generated/prisma/enums.js';

/**
 * Sociétés dont la personne peut lire les pièces (R5) ; ailleurs, répondre 404.
 * Une écriture porte toujours sur la société active seule.
 */
export function societesLisibles({
  societes,
  societeActive,
  droits,
}: Pick<
  UtilisateurConnecte,
  'societes' | 'societeActive' | 'droits'
>): CodeSociete[] {
  if (!societeActive) return [];
  return droits.includes('vue-consolidee')
    ? societes.map(({ code }) => code)
    : [societeActive.code];
}
