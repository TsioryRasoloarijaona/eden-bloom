import { Banc } from './comptes.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

it.each([
  ['désactivé', { actif: false }],
  ['rétrogradé', { administrateur: false }],
])(
  'R13 - un administrateur jamais activé ne compte pas : le dernier ne peut pas être %s',
  async (_cas, champs) => {
    await banc.inviter({ administrateur: true });
    const reponse = await banc.modifier(banc.racine.id, champs);
    expect(reponse.status).toBe(409);
    expect(await banc.fiche(banc.racine.id)).toMatchObject({
      actif: true,
      administrateur: true,
    });
  },
);

it('R13 - un administrateur jamais activé peut, lui, être désactivé', async () => {
  const { personne } = await banc.inviter({ administrateur: true });
  const { status } = await banc.modifier(personne.id, { actif: false });
  expect(status).toBe(200);
});

it('R13 - une fois l’autre activé, le premier peut partir', async () => {
  const { personne, jeton } = await banc.inviter({ administrateur: true });
  await banc.activer(jeton);
  const { status } = await banc.modifier(banc.racine.id, { actif: false });
  expect(status).toBe(200);
  banc.remplacerRacine(personne);
  expect((await banc.fiche(personne.id)).actif).toBe(true);
});
