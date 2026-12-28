import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { creerApp } from './outils.js';

const RACINE = fileURLToPath(new URL('../../..', import.meta.url));
const CLIENT = `${RACINE}/packages/client`;

function verifierClient() {
  // shell : sous Windows, pnpm est un script .cmd. Commande fixe, sans argument.
  const { status, stdout, stderr } = spawnSync('pnpm client:verifier', {
    cwd: RACINE,
    shell: true,
    encoding: 'utf8',
  });
  return { code: status, sortie: stdout + stderr };
}

describe('R7 - contrat OpenAPI et client généré', () => {
  it('R7 - /openapi.json décrit /health et correspond au contrat versionné', async () => {
    const app = await creerApp();
    try {
      const { body } = await request(app.getHttpServer())
        .get('/openapi.json')
        .expect(200);
      expect(body.openapi).toMatch(/^3\./);
      expect(Object.keys(body.paths['/health'].get.responses)).toEqual(
        expect.arrayContaining(['200', '503']),
      );
      const versionne = await readFile(`${CLIENT}/openapi.json`, 'utf8');
      expect(JSON.parse(versionne)).toEqual(body);
    } finally {
      await app.close();
    }
  });

  it('R7 - client:verifier réussit quand le client est à jour', () => {
    const { code, sortie } = verifierClient();
    expect(code, sortie).toBe(0);
  }, 120_000);

  it.each([
    ['openapi.json', (t: string) => t.replace('/health', '/ancienne-route')],
    ['src/schema.d.ts', (t: string) => t.replace('/health', '/ancienne-route')],
  ])(
    'R7 - client:verifier échoue quand %s est périmé',
    async (fichier, perimer) => {
      const chemin = `${CLIENT}/${fichier}`;
      const original = await readFile(chemin, 'utf8');
      const perime = perimer(original);
      expect(perime).not.toBe(original);
      try {
        await writeFile(chemin, perime);
        expect(verifierClient().code).not.toBe(0);
      } finally {
        await writeFile(chemin, original);
      }
    },
    120_000,
  );
});
