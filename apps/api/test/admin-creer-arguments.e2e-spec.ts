import { spawnSync } from 'node:child_process';
import { emailFictif } from './comptes.js';
import { DOSSIER_API } from './outils.js';

it('admin:creer - refuse un nom sans guillemets et montre l’usage', () => {
  // shell : sous Windows, pnpm est un script .cmd. Valeurs fixes.
  const { status, stdout, stderr } = spawnSync(
    `pnpm admin:creer ${emailFictif('arguments')} Prenom Nom`,
    { cwd: `${DOSSIER_API}/../..`, shell: true, encoding: 'utf8' },
  );
  expect(status).not.toBe(0);
  expect(stdout + stderr).toMatch(/Usage : pnpm admin:creer/);
  expect(stdout + stderr).not.toContain('#jeton=');
});
