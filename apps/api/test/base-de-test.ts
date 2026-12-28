/** Rend l'adresse si le nom de la base finit par _test, sinon lève une erreur. */
export function urlBaseDeTest(databaseUrl: string): string {
  // canParse d'abord : l'erreur de new URL() contient l'adresse.
  if (
    !URL.canParse(databaseUrl) ||
    !new URL(databaseUrl).pathname.endsWith('_test')
  ) {
    throw new Error(
      'Tests refusés : DATABASE_URL doit viser une base dont le nom finit par _test.',
    );
  }
  return databaseUrl;
}
