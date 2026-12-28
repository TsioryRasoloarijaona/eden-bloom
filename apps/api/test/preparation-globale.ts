import { prisma } from './outils.js';
import { environnementDeTest } from './environnement.js';

/** Une fois avant toute la suite : applique les migrations à la base de test. */
export default function preparer() {
  const { code, sortie } = prisma(['migrate', 'deploy'], environnementDeTest());
  if (code !== 0)
    throw new Error(`prisma migrate deploy a échoué :\n${sortie}`);
}
