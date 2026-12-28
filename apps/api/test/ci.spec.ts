import { existsSync } from 'node:fs';

// Le comportement de la CI se vérifie sur GitHub.
it.each(['api.yml', 'web.yml'])('R6 - la CI séparée %s existe', (fichier) => {
  const chemin = new URL(
    `../../../.github/workflows/${fichier}`,
    import.meta.url,
  );
  expect(existsSync(chemin)).toBe(true);
});
