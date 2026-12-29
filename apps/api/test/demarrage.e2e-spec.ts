import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { DOSSIER_API, portLibre } from './outils.js';

// Le vrai main.ts, compilé puis lancé : lui seul prouve que l'API refuse de
// démarrer et qu'elle applique configurerApp.
const SORTIE = 'dist/test-demarrage';

describe('Démarrage de l’API', () => {
  let api: ChildProcess | undefined;
  let journal = '';

  function demarrer(env: Record<string, string>) {
    journal = '';
    api = spawn(process.execPath, [`${SORTIE}/main.js`], {
      cwd: DOSSIER_API,
      env: { ...process.env, ...env },
    });
    api.stdout!.on('data', (d) => (journal += String(d)));
    api.stderr!.on('data', (d) => (journal += String(d)));
    return api;
  }

  beforeAll(() => {
    const { status, stdout } = spawnSync(
      process.execPath,
      [
        'node_modules/typescript/bin/tsc',
        '-p',
        'tsconfig.build.json',
        '--outDir',
        SORTIE,
        '--incremental',
        'false',
      ],
      { cwd: DOSSIER_API, encoding: 'utf8' },
    );
    expect(status, stdout).toBe(0);
  });

  afterEach(async () => {
    if (api && api.exitCode === null && api.signalCode === null) {
      api.kill();
      await once(api, 'exit');
    }
  });

  it.each([
    ['APP_ENV', 'valeur-fictive'],
    ['DATABASE_URL', 'valeur-fictive'],
    ['CLE_CHIFFREMENT', 'valeur-fictive'],
  ])('R1 - refuse de démarrer si %s est invalide', async (variable, valeur) => {
    const processus = demarrer({
      PORT: String(await portLibre()),
      [variable]: valeur,
    });
    const [code] = (await once(processus, 'close', {
      signal: AbortSignal.timeout(20_000),
    })) as [number | null];

    expect(code).not.toBe(0);
    expect(journal).toContain(variable);
    expect(journal).not.toContain(valeur);
  });

  it('R1 - démarre sur PORT avec une configuration valide', async () => {
    const port = await portLibre();
    demarrer({ PORT: String(port) });
    await vi.waitFor(
      async () => {
        const reponse = await fetch(`http://localhost:${port}/health`);
        expect(reponse.status).toBe(200);
      },
      { timeout: 30_000, interval: 200 },
    );
    const contrat = await fetch(`http://localhost:${port}/openapi.json`);
    expect(contrat.status).toBe(200);
  });
});
