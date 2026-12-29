import request from 'supertest';
import {
  Banc,
  emailFictif,
  ID_INCONNU,
  lignesDeLaBase,
  type Navigateur,
  reponsesRecues,
} from './comptes.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

type Route = ['get' | 'post' | 'put' | 'patch', string, object?];

const nouveau = () => ({
  email: emailFictif('intrus'),
  nom: 'Intrus Fictif',
  societes: ['EB'],
  administrateur: true,
  sensible: true,
});

const ROUTES_ADMIN = (id: string): Route[] => [
  ['get', '/societes'],
  ['get', '/utilisateurs'],
  ['post', '/utilisateurs', nouveau()],
  ['get', `/utilisateurs/${id}`],
  ['patch', `/utilisateurs/${id}`, { version: 1, administrateur: true }],
  ['post', `/utilisateurs/${id}/lien`],
  ['post', `/utilisateurs/${id}/reinitialiser-code`],
];

const ROUTES_CONNECTE: Route[] = [
  ['post', '/deconnexion'],
  ['get', '/moi'],
  ['put', '/moi/societe', { code: 'EB' }],
  ['post', '/moi/code/preparer'],
  ['post', '/moi/code/confirmer', { code: '123456' }],
];

/** Statut de chaque route, pour voir d'un coup celles qui laissent passer. */
async function statuts(nav: Navigateur, routes: Route[]) {
  const resultat: Record<string, number> = {};
  for (const [methode, chemin, corps] of routes) {
    const { status } = await nav.appeler(methode, chemin, corps);
    resultat[`${methode} ${chemin}`] = status;
  }
  return resultat;
}

const tous = (routes: Route[], statut: number) =>
  Object.fromEntries(routes.map(([m, c]) => [`${m} ${c}`, statut]));

describe('R1 - les deux sociétés', () => {
  it('R1 - Eden Bloom et Veggie X existent dès l’installation', async () => {
    const reponse = await (await banc.admin()).lire('/societes');
    expect(reponse.status).toBe(200);
    const societes = (reponse.body as any[]).toSorted((a, b) =>
      a.code.localeCompare(b.code),
    );
    expect(societes).toEqual([
      {
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        code: 'EB',
        nom: 'Eden Bloom',
        pays: expect.stringMatching(/^(MA|Maroc)$/),
        fuseauHoraire: 'Africa/Casablanca',
      },
      {
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        code: 'VX',
        nom: 'Veggie X',
        pays: expect.stringMatching(/^(ES|Espagne)$/),
        fuseauHoraire: 'Europe/Madrid',
      },
    ]);
    const enBase = await banc.base.$queryRaw<{ code: string }[]>`
      SELECT code::text AS code FROM societe ORDER BY 1`;
    expect(enBase).toEqual([{ code: 'EB' }, { code: 'VX' }]);
  });

  it('R1 - même un administrateur ne peut ni en créer ni en supprimer', async () => {
    const admin = await banc.admin();
    const [{ id }] = (await admin.lire('/societes')).body;
    const societe = {
      code: 'ZZ',
      nom: 'Fictive',
      pays: 'FR',
      fuseauHoraire: 'Europe/Paris',
    };
    expect([404, 405]).toContain(
      (await admin.poster('/societes', societe)).status,
    );
    for (const cible of [id, 'EB']) {
      const { status } = await admin.appeler('delete', `/societes/${cible}`);
      expect([404, 405]).toContain(status);
    }
    expect((await admin.lire('/societes')).body).toHaveLength(2);
  });
});

describe('R3 - toute route exige une connexion', () => {
  it('R3 - sans connexion, 401 partout', async () => {
    const routes = [...ROUTES_CONNECTE, ...ROUTES_ADMIN(banc.racine.id)];
    expect(await statuts(banc.navigateur(), routes)).toEqual(tous(routes, 401));
  });

  // Attrape aussi une route ajoutée plus tard et oubliée.
  it('R3 - toute route du contrat est protégée, sauf les publiques', async () => {
    const publiques = [
      '/health',
      '/openapi.json',
      '/connexion',
      '/connexion/code',
      '/activation',
    ];
    const { body } = await request(banc.app.getHttpServer())
      .get('/openapi.json')
      .expect(200);
    const routes = Object.entries<object>(body.paths)
      .filter(([chemin]) => !publiques.includes(chemin))
      .flatMap(([chemin, methodes]) =>
        Object.keys(methodes).map(
          (m) => [m, chemin.replace(/\{\w+\}/g, ID_INCONNU)] as Route,
        ),
      );
    expect(routes.length).toBeGreaterThanOrEqual(12);
    expect(await statuts(banc.navigateur(), routes)).toEqual(tous(routes, 401));
  });

  it('R3 - les routes publiques répondent sans connexion', async () => {
    const nav = banc.navigateur();
    expect((await nav.lire('/health')).status).toBe(200);
    // Hors de reponsesRecues : le contrat nomme le champ motDePasse.
    await request(banc.app.getHttpServer()).get('/openapi.json').expect(200);
    expect((await nav.poster('/connexion', {})).status).toBe(400);
    expect((await nav.poster('/activation', {})).status).toBe(400);
  });

  it('R3 - un cookie inventé ne vaut rien', async () => {
    const reponse = await banc.navigateur().appeler('get', '/moi', undefined, {
      Cookie: 'session=fictif; __Host-session=fictif',
    });
    expect(reponse.status).toBe(401);
  });
});

describe('R4 - comptes gérés par les administrateurs seulement', () => {
  it.each([
    ['ordinaire', false],
    ['sensible', true],
  ])(
    'R4 - un compte %s non administrateur reçoit 403',
    async (_cas, sensible) => {
      const personne = await banc.compte({ sensible });
      const nav = await banc.connecter(personne);
      const avant = await banc.fiche(personne.id);

      // Y compris sur sa propre fiche : il ne peut pas se promouvoir.
      const routes = ROUTES_ADMIN(personne.id);
      expect(await statuts(nav, routes)).toEqual(tous(routes, 403));
      const surAutrui = ROUTES_ADMIN(banc.racine.id);
      expect(await statuts(nav, surAutrui)).toEqual(tous(surAutrui, 403));

      expect(await banc.fiche(personne.id)).toEqual(avant);
      const { body } = await (await banc.admin()).lire('/utilisateurs');
      expect((body as any[]).some((u) => u.email.startsWith('intrus'))).toBe(
        false,
      );
    },
  );

  it('R4 - un identifiant inconnu donne 403, pas 404, à un non-administrateur', async () => {
    const nav = await banc.connecter(await banc.compte());
    expect((await nav.lire(`/utilisateurs/${ID_INCONNU}`)).status).toBe(403);
  });

  it('R4 - un administrateur rétrogradé perd l’accès aussitôt', async () => {
    const personne = await banc.compte({ administrateur: true });
    const nav = await banc.connecter(personne);
    expect((await nav.lire('/utilisateurs')).status).toBe(200);
    expect(
      (await banc.modifier(personne.id, { administrateur: false })).status,
    ).toBe(200);
    expect([401, 403]).toContain((await nav.lire('/utilisateurs')).status);
  });
});

describe('R12 - société active', () => {
  it('R12 - une seule société : active d’office, l’autre est refusée', async () => {
    const nav = await banc.connecter(await banc.compte({ societes: ['VX'] }));
    const { body } = await nav.lire('/moi');
    expect(body.societes).toEqual([{ code: 'VX', nom: 'Veggie X' }]);
    expect(body.societeActive).toBe('VX');

    const refus = await nav.appeler('put', '/moi/societe', { code: 'EB' });
    expect(refus.status).toBe(403);
    expect((await nav.lire('/moi')).body.societeActive).toBe('VX');
  });

  it('R12 - deux sociétés : aucune au départ, puis choix et changement', async () => {
    const nav = await banc.connecter(
      await banc.compte({ societes: ['EB', 'VX'] }),
    );
    expect((await nav.lire('/moi')).body.societeActive).toBeNull();
    for (const code of ['EB', 'VX']) {
      const choix = await nav.appeler('put', '/moi/societe', { code });
      expect(choix.status).toBe(200);
      expect(choix.body.societeActive).toBe(code);
      expect((await nav.lire('/moi')).body).toEqual(choix.body);
    }
  });

  it.each([
    ['inconnue', { code: 'ZZ' }],
    ['absente', {}],
  ])('R12 - une société %s est refusée', async (_cas, corps) => {
    const nav = await banc.connecter(await banc.compte());
    const { status } = await nav.appeler('put', '/moi/societe', corps);
    expect([400, 403]).toContain(status);
  });

  it('R12 - une société retirée n’est plus active, même en cours de session', async () => {
    const personne = await banc.compte({ societes: ['EB', 'VX'] });
    const nav = await banc.connecter(personne);
    await nav.appeler('put', '/moi/societe', { code: 'EB' });
    expect(
      (await banc.modifier(personne.id, { societes: ['VX'] })).status,
    ).toBe(200);

    expect((await nav.lire('/moi')).body.societeActive).not.toBe('EB');
    const retour = await nav.appeler('put', '/moi/societe', { code: 'EB' });
    expect([401, 403]).toContain(retour.status);
  });
});

it('SEC-01 - aucune réponse ne contient un secret gardé en base', async () => {
  const personne = await banc.compte({ administrateur: true });
  const nav = await banc.connecter(personne);
  await banc.inviter(); // un lien encore valable, donc haché en base
  await nav.lire('/moi');
  await nav.lire('/utilisateurs');
  await nav.lire(`/utilisateurs/${personne.id}`);

  const METIER = ['societe', 'appartenance'];
  const secrets = (await lignesDeLaBase(banc.base))
    .filter(({ table }) => !METIER.includes(table))
    .flatMap(({ table, texte }) =>
      Object.values(JSON.parse(texte) as Record<string, unknown>)
        .filter((v) => typeof v === 'string')
        // Hachages et secrets chiffrés : longs, ni date, ni UUID, ni e-mail.
        .filter((v) => v.length >= (table === 'utilisateur' ? 60 : 30))
        .filter((v) => !/^\d{4}-\d\d-\d\d|^[0-9a-f-]{36}$|@/.test(v)),
    );
  expect(secrets.length).toBeGreaterThanOrEqual(3);

  const recu = reponsesRecues.join('\n');
  expect(recu).toContain(personne.email);
  expect(secrets.filter((s) => recu.includes(s))).toEqual([]);
  expect(recu).not.toMatch(/\$scrypt\$|"(motDePasse|hachage|hash)\w*"\s*:/i);
});
