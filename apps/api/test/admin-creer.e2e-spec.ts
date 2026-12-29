import { adminCreer, Banc, emailFictif } from './comptes.js';

// Banc.ouvrir() lance déjà « pnpm admin:creer » et se sert de son lien.
let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

it('admin:creer - donne un administrateur actif, sensible, rattaché à une société', async () => {
  const fiche = await banc.fiche(banc.racine.id);
  expect(fiche).toMatchObject({
    email: banc.racine.email,
    nom: 'Racine Fictive',
    actif: true,
    administrateur: true,
    sensible: true,
  });
  expect([1, 2]).toContain(fiche.societes.length); // R2
});

it('admin:creer - refuse un e-mail déjà pris, sans toucher au compte', async () => {
  const avant = await banc.fiche(banc.racine.id);
  const { code, sortie } = adminCreer(
    banc.racine.email.toUpperCase(),
    'Autre Nom',
  );
  expect(code).not.toBe(0);
  expect(sortie).not.toContain('#jeton=');
  expect(await banc.fiche(banc.racine.id)).toEqual(avant);
});

it('admin:creer - refuse un e-mail illisible', () => {
  const { code, sortie } = adminCreer('pas-un-email', 'Nom Fictif');
  expect(code).not.toBe(0);
  expect(sortie).not.toContain('#jeton=');
  expect(sortie).toMatch(/e-?mail/i);
});

it('admin:creer - n’affiche ni l’adresse de la base ni la clé', () => {
  const { sortie } = adminCreer(emailFictif('second'), 'Second Fictif');
  expect(sortie).not.toContain(process.env.CLE_CHIFFREMENT);
  expect(sortie).not.toContain('postgresql://');
});
