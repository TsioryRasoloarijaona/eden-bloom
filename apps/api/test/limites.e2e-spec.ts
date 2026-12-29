import {
  Banc,
  emailFictif,
  lignesDeLaBase,
  MOT_DE_PASSE,
  Navigateur,
} from './comptes.js';
import { creerApp } from './outils.js';

const MAUVAIS = 'Mauvais-mot-de-passe-9';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

const essayer = async (
  nav: Navigateur,
  email: string,
  motDePasse = MAUVAIS,
  entetes = {},
) =>
  (await nav.appeler('post', '/connexion', { email, motDePasse }, entetes))
    .status;

describe('R9 - plafond par adresse réseau', () => {
  it('R9 - 150 essais simultanés sur des e-mails différents : 50 vérifiés au plus', async () => {
    const personne = await banc.compte();
    const nav = banc.navigateur();
    const statuts = await Promise.all(
      Array.from({ length: 150 }, () => essayer(nav, emailFictif('inconnu'))),
    );
    expect(new Set(statuts)).toEqual(new Set([401, 429]));
    expect(statuts.filter((s) => s === 401)).toHaveLength(50);

    expect(await essayer(nav, personne.email, MOT_DE_PASSE)).toBe(429);
    // Une autre adresse n'est pas gênée.
    expect(await essayer(banc.navigateur(), personne.email, MOT_DE_PASSE)).toBe(
      200,
    );
  });

  it('R9 - un refus par adresse ne compte pas contre l’e-mail', async () => {
    const { email } = await banc.compte();
    const nav = banc.navigateur();
    await Promise.all(
      Array.from({ length: 50 }, () => essayer(nav, emailFictif('inconnu'))),
    );
    const compter = async () =>
      (await lignesDeLaBase(banc.base)).filter((l) => l.table === 'echec')
        .length;
    const avant = await compter();
    expect(await essayer(nav, email)).toBe(429);
    expect(await compter()).toBe(avant);
  });

  it('R9 - les connexions réussies ne remplissent pas le plafond', async () => {
    const { email } = await banc.compte();
    const nav = banc.navigateur();
    for (let i = 0; i < 52; i++) {
      expect(await essayer(nav, email, MOT_DE_PASSE)).toBe(200);
    }
  });
});

it('R9 - une connexion réussie n’efface pas les échecs déjà comptés', async () => {
  const { email } = await banc.compte();
  const nav = banc.navigateur();
  for (let i = 0; i < 4; i++) expect(await essayer(nav, email)).toBe(401);
  expect(await essayer(nav, email, MOT_DE_PASSE)).toBe(200);
  expect(await essayer(nav, email)).toBe(401);
  expect(await essayer(nav, email)).toBe(429);
});

describe('R9 - adresse annoncée par un relais', () => {
  const statutsAvecRelais = async (nav: Navigateur) => {
    const email = emailFictif('inconnu');
    const statuts: number[] = [];
    for (let i = 1; i <= 6; i++) {
      statuts.push(
        await essayer(nav, email, MAUVAIS, {
          'X-Forwarded-For': `203.0.113.${i}`,
        }),
      );
    }
    return statuts;
  };

  it('par défaut, X-Forwarded-For ne contourne pas l’attente', async () => {
    expect(await statutsAvecRelais(banc.navigateur())).toEqual([
      401, 401, 401, 401, 401, 429,
    ]);
  });

  it('PROXY_DE_CONFIANCE : l’adresse donnée par ce relais est crue', async () => {
    const app = await creerApp(
      { PROXY_DE_CONFIANCE: '127.0.0.0/8' },
      { hachageRapide: true },
    );
    try {
      await app.listen(0);
      expect(await statutsAvecRelais(new Navigateur(app))).toEqual(
        Array(6).fill(401),
      );
    } finally {
      delete process.env.PROXY_DE_CONFIANCE;
      await app.close();
    }
  });
});
