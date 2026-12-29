import { inspect } from 'node:util';
import { lireConfig } from './config.js';

const SERVEUR =
  'postgresql://agent_fictif:motdepasse-fictif@serveur-fictif:5432';

const CLE = Buffer.alloc(32, 'cle-fictive');

const ENV_VALIDE = {
  APP_ENV: 'test',
  DATABASE_URL: `${SERVEUR}/erp_test`,
  PORT: '3100',
  CLE_CHIFFREMENT: CLE.toString('base64'),
};

/** Tout ce qu'un journal pourrait montrer de l'erreur, cause comprise. */
function refus(env: Record<string, string | undefined>): string {
  let erreur: unknown;
  try {
    lireConfig(env);
  } catch (e) {
    erreur = e;
  }
  expect(erreur, 'la configuration aurait dû être refusée').toBeInstanceOf(
    Error,
  );
  return inspect(erreur, { depth: null });
}

describe('R1 - contrôle de la configuration', () => {
  it('R1 - rend la configuration lue, le port en nombre', () => {
    expect(lireConfig(ENV_VALIDE)).toMatchObject({
      appEnv: 'test',
      databaseUrl: `${SERVEUR}/erp_test`,
      port: 3100,
    });
  });

  it('EBXV-11 - rend la clé de chiffrement sous le nom cleChiffrement', () => {
    const { cleChiffrement } = lireConfig(ENV_VALIDE) as unknown as {
      cleChiffrement: string | Uint8Array;
    };
    const octets =
      typeof cleChiffrement === 'string'
        ? Buffer.from(cleChiffrement, 'base64')
        : Buffer.from(cleChiffrement);
    expect(octets).toEqual(CLE);
  });

  describe.each(['APP_ENV', 'DATABASE_URL', 'PORT', 'CLE_CHIFFREMENT'])(
    '%s',
    (variable) => {
      it.each([
        ['absente', undefined],
        ['vide', ''],
      ])('R1 - refuse une valeur %s et nomme la variable', (_cas, valeur) => {
        const affiche = refus({ ...ENV_VALIDE, [variable]: valeur });
        expect(affiche).toContain(variable);
        expect(affiche).not.toContain('motdepasse-fictif');
      });
    },
  );

  it.each([
    ['trop courte (31 octets)', Buffer.alloc(31, 7).toString('base64')],
    ['trop longue (33 octets)', Buffer.alloc(33, 7).toString('base64')],
    ['pas en base64', '!cle-fictive-de-44-caracteres-pas-en-base64!'],
    ['32 caractères au lieu de 32 octets', 'clefictiveclefictiveclefictive12'],
  ])('EBXV-11 - refuse CLE_CHIFFREMENT %s, sans l’afficher', (_cas, valeur) => {
    const affiche = refus({ ...ENV_VALIDE, CLE_CHIFFREMENT: valeur });
    expect(affiche).toContain('CLE_CHIFFREMENT');
    expect(affiche).not.toContain(valeur);
  });

  it.each([
    ['APP_ENV', 'valeur-fictive'],
    ['DATABASE_URL', 'valeur-fictive'],
    ['DATABASE_URL', 'https://valeur-fictive/erp_test'],
    ['PORT', 'valeur-fictive'],
    ['PORT', '3100valeur-fictive'],
    ['PORT', '-31977'],
    ['PORT', '31977.5'],
    ['PORT', '70977'],
  ])(
    'R1 - refuse %s invalide sans afficher sa valeur (%s)',
    (variable, valeur) => {
      const affiche = refus({ ...ENV_VALIDE, [variable]: valeur });
      expect(affiche).toContain(variable);
      expect(affiche).not.toContain(valeur);
      expect(affiche).not.toContain('motdepasse-fictif');
    },
  );
});

describe('R2 - environnements', () => {
  it.each([
    ['developpement', 'erp_dev'],
    ['test', 'erp_test'],
    ['recette', 'erp_recette'],
    ['production', 'erp_production'],
  ])('R2 - accepte APP_ENV=%s', (appEnv, base) => {
    const config = lireConfig({
      ...ENV_VALIDE,
      APP_ENV: appEnv,
      DATABASE_URL: `${SERVEUR}/${base}`,
      WEB_ORIGIN: 'https://web.exemple.test',
    });
    expect(config.appEnv).toBe(appEnv);
  });

  it.each(['development', 'prod', 'Production', 'staging'])(
    'R2 - refuse APP_ENV=%s',
    (appEnv) => {
      expect(refus({ ...ENV_VALIDE, APP_ENV: appEnv })).toContain('APP_ENV');
    },
  );
});

describe('WEB_ORIGIN, obligatoire hors développement et test', () => {
  it.each(['developpement', 'test'])('facultative en %s', (appEnv) => {
    expect(() => lireConfig({ ...ENV_VALIDE, APP_ENV: appEnv })).not.toThrow();
  });

  it.each([
    ['recette', 'erp_recette'],
    ['production', 'erp_production'],
  ])('refusée si absente en %s, en la nommant', (appEnv, base) => {
    const affiche = refus({
      ...ENV_VALIDE,
      APP_ENV: appEnv,
      DATABASE_URL: `${SERVEUR}/${base}`,
    });
    expect(affiche).toContain('WEB_ORIGIN');
    expect(affiche).not.toContain('motdepasse-fictif');
  });
});
