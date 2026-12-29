import {
  avancer,
  Banc,
  codeSuivant,
  lignesDeLaBase,
  MINUTE,
  type Navigateur,
} from './comptes.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

const preparer = async (nav: Navigateur) => {
  const reponse = await nav.poster('/moi/code/preparer');
  expect(reponse.status, reponse.text).toBe(200);
  const { secret, uri } = reponse.body as { secret: string; uri: string };
  expect(new URL(uri).searchParams.get('secret')).toBe(secret);
  return secret;
};

async function aConfigurer() {
  const personne = await banc.compte({ sensible: true });
  return {
    personne,
    nav: await banc.identifier(personne, 'configurer-code'),
  };
}

it('R7 - recharger la page rend la même clé, qui marche encore', async () => {
  const { personne, nav } = await aConfigurer();
  personne.secret = await preparer(nav);
  avancer(9 * MINUTE);
  expect(await preparer(nav)).toBe(personne.secret);
  const { status } = await nav.poster('/moi/code/confirmer', {
    code: codeSuivant(personne),
  });
  expect(status).toBe(200);
});

it('R7 - deux onglets ouverts en même temps voient la même clé', async () => {
  const { nav } = await aConfigurer();
  const cles = await Promise.all(
    Array.from({ length: 5 }, () => preparer(nav)),
  );
  expect(new Set(cles).size).toBe(1);
});

it('R7 - une nouvelle clé après 10 minutes, même en rechargeant souvent', async () => {
  const { nav } = await aConfigurer();
  const premiere = await preparer(nav);
  avancer(6 * MINUTE);
  expect(await preparer(nav)).toBe(premiere);
  avancer(4 * MINUTE + 1_000);
  expect(await preparer(nav)).not.toBe(premiere);
});

// Sinon un voleur de mot de passe connaîtrait la clé que la victime va scanner.
it('R7 - une autre session ne voit jamais la clé préparée', async () => {
  const { personne, nav } = await aConfigurer();
  const cle = await preparer(nav);
  const autre = await banc.identifier(personne, 'configurer-code');
  expect(await preparer(autre)).not.toBe(cle);
});

it('R7 - la clé en attente n’est pas lisible en base', async () => {
  const { personne, nav } = await aConfigurer();
  const cle = await preparer(nav);
  const contenu = (await lignesDeLaBase(banc.base))
    .map((l) => l.texte)
    .join('\n');
  expect(contenu).toContain(personne.id);
  expect(contenu).not.toContain(cle);
});
