import { setTimeout } from 'node:timers/promises';
import {
  Banc,
  emailFictif,
  lignesDeLaBase,
  MOT_DE_PASSE,
  type Navigateur,
} from './comptes.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

const nouveau = (champs: object = {}) => ({
  email: emailFictif('ecriture'),
  nom: 'Agent Fictif',
  societes: ['EB'],
  administrateur: false,
  sensible: false,
  ...champs,
});

describe('R4 - auteur relu au moment d’écrire', () => {
  type Ecriture = (nav: Navigateur, id: string) => Promise<{ status: number }>;
  const ECRITURES: [string, Ecriture][] = [
    ['créer un compte', (nav) => nav.poster('/utilisateurs', nouveau())],
    [
      'modifier un compte',
      (nav, id) =>
        nav.appeler('patch', `/utilisateurs/${id}`, {
          version: 1,
          nom: 'Glissé',
        }),
    ],
    ['donner un lien', (nav, id) => nav.poster(`/utilisateurs/${id}/lien`)],
    [
      'réinitialiser un code',
      (nav, id) => nav.poster(`/utilisateurs/${id}/reinitialiser-code`),
    ],
  ];

  it.each(
    ECRITURES.flatMap(([nom, ecrire]) => [
      { nom, ecrire, perte: 'administrateur' },
      { nom, ecrire, perte: 'actif' },
    ]),
  )(
    '$nom : refusé si l’auteur perd « $perte » pendant la requête',
    async ({ ecrire, perte }) => {
      const auteur = await banc.compte({ administrateur: true });
      const nav = await banc.connecter(auteur);
      const cible = await banc.compte();
      // Sans les échecs ni les sessions, qui changent sans écriture d'administrateur.
      const etat = async () =>
        (await lignesDeLaBase(banc.base))
          .filter(({ table }) =>
            ['utilisateur', 'appartenance', 'lien_activation'].includes(table),
          )
          .map(({ texte }) => texte)
          .filter((texte) => !texte.includes(auteur.email))
          .toSorted();
      const avant = await etat();

      // Le compte de l'auteur change sous verrou, après le contrôle du garde.
      let reponse!: Promise<{ status: number }>;
      await banc.base.$transaction(
        async (tx) => {
          await tx.utilisateur.update({
            where: { id: auteur.id },
            data: { [perte]: false },
          });
          reponse = ecrire(nav, cible.id);
          await setTimeout(1_500);
        },
        { timeout: 20_000 },
      );
      expect((await reponse).status).toBe(403);
      expect(await etat()).toEqual(avant);
    },
  );
});

it('R5 - pas de lien pour un compte désactivé', async () => {
  const { id } = await banc.compte();
  expect((await banc.modifier(id, { actif: false })).status).toBe(200);
  const admin = await banc.admin();
  expect((await admin.poster(`/utilisateurs/${id}/lien`)).status).toBe(409);
  const liens = (await lignesDeLaBase(banc.base)).filter(
    (l) => l.table === 'lien_activation' && l.texte.includes(id),
  );
  expect(liens).toEqual([]);
});

describe('Caractères de contrôle', () => {
  it.each([
    ['nul', '\u0000'],
    ['cloche', '\u0007'],
    ['retour à la ligne', '\n'],
    ['C1', '\u0085'],
    ['demi-caractère', '\uD800'],
  ])('400 pour un caractère %s, partout', async (_nom, c) => {
    const admin = await banc.admin();
    const cible = await banc.compte();
    const anonyme = banc.navigateur();
    const sensible = await banc.identifier(
      await banc.compte({ sensible: true }),
      'configurer-code',
    );
    const texte = `abc${c}def-assez-long`;
    const reponses = [
      await admin.poster('/utilisateurs', nouveau({ nom: texte })),
      await admin.poster('/utilisateurs', nouveau({ email: `a${c}b@x.test` })),
      await admin.appeler('patch', `/utilisateurs/${cible.id}`, {
        version: 1,
        nom: texte,
      }),
      await anonyme.poster('/connexion', {
        email: cible.email,
        motDePasse: texte,
      }),
      await anonyme.poster('/activation', {
        jeton: texte,
        motDePasse: MOT_DE_PASSE,
      }),
      await anonyme.poster('/activation', {
        jeton: 'jeton-fictif',
        motDePasse: texte,
      }),
      await sensible.poster('/moi/code/confirmer', { code: `123${c}456` }),
    ];
    expect(reponses.map((r) => r.status)).toEqual(reponses.map(() => 400));
    // Le mot de passe est refusé pour lui-même, pas à cause du jeton.
    expect(reponses[5].text).toContain('motDePasse');
    expect(reponses[6].text).not.toContain('incorrect');
  });
});
