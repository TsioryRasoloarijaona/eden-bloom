import type { Prisma } from '../generated/prisma/client.js';

/**
 * R10 : ferme toutes les sessions d'un compte. La nouvelle génération annule
 * aussi celle qu'une connexion ouvrirait au même instant.
 */
export async function fermerSessions(
  tx: Prisma.TransactionClient,
  utilisateurId: string,
): Promise<void> {
  await tx.utilisateur.update({
    where: { id: utilisateurId },
    data: { generation: { increment: 1 } },
  });
  await tx.session.deleteMany({ where: { utilisateurId } });
}
