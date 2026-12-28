import { prisma } from './outils.js';

// La préparation globale a déjà appliqué les migrations à la base de test.
// Le rejeu sur une base vide se vérifie dans la CI.
it('R5 - les migrations donnent exactement le schéma Prisma', () => {
  const { code, sortie } = prisma(
    [
      'migrate',
      'diff',
      '--exit-code',
      '--from-config-datasource',
      '--to-schema',
      'prisma/schema.prisma',
    ],
    { DATABASE_URL: process.env.DATABASE_URL! },
  );
  expect(code, sortie).toBe(0);
});
