import { randomUUID } from 'node:crypto';
import {
  Banc,
  type Navigateur,
  type Personne,
  type RoleAttribue,
} from './comptes.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

const role = (societe: string, nom: string): RoleAttribue => ({
  societe,
  role: nom,
});
const DIRECTION = [role('EB', 'direction'), role('VX', 'direction')];
const LES_DEUX = ['EB', 'VX'];
const TOUS_LES_MENUS = [
  'dossiers',
  'clients',
  'commandes',
  'achats',
  'stocks',
  'qualite',
  'export',
  'import',
  'transport',
  'finance',
  'pilotage',
];
const MENUS_ACHATS = ['dossiers', 'commandes', 'achats'];
const MENUS_COMMERCIAL = ['dossiers', 'clients', 'commandes', 'transport'];

const ouvrir = async (demande: Parameters<Banc['compte']>[0]) => {
  const personne = await banc.compte(demande);
  return { personne, nav: await banc.connecter(personne) };
};

async function lireMoi(nav: Navigateur) {
  const { status, body, text } = await nav.lire('/moi');
  expect(status, text).toBe(200);
  return body;
}

async function activer(nav: Navigateur, code: string) {
  const reponse = await nav.appeler('put', '/moi/societe', { code });
  expect(reponse.status, reponse.text).toBe(200);
  return reponse.body;
}

/** Rôle que l'API refuserait : écrit directement en base. */
async function insererRole(id: string, { societe, role: nom }: RoleAttribue) {
  const lignes = await banc.base.$executeRaw`
    INSERT INTO role_attribue (id, appartenance_id, role)
    SELECT gen_random_uuid(), a.id, ${nom}::role
    FROM appartenance a JOIN societe s ON s.id = a.societe_id
    WHERE a.utilisateur_id = ${id}::uuid AND s.code::text = ${societe}`;
  expect(lignes).toBe(1);
}

describe('R1 - menus rendus par le serveur', () => {
  it('R1 - ils suivent la société active, sans se mélanger', async () => {
    const { nav } = await ouvrir({
      societes: LES_DEUX,
      roles: [role('EB', 'achats'), role('VX', 'commercial')],
    });
    for (const [code, menus] of [
      ['EB', MENUS_ACHATS],
      ['VX', MENUS_COMMERCIAL],
      ['EB', MENUS_ACHATS],
    ] as const) {
      const choix = await activer(nav, code);
      expect(choix).toMatchObject({ societeActive: code, menus });
      expect(await lireMoi(nav)).toEqual(choix);
    }
  });

  it('R1 - la direction voit tout depuis chaque société', async () => {
    const { nav } = await ouvrir({ societes: LES_DEUX, roles: DIRECTION });
    for (const code of LES_DEUX) {
      expect((await activer(nav, code)).menus).toEqual(TOUS_LES_MENUS);
      expect((await lireMoi(nav)).menus).toEqual(TOUS_LES_MENUS);
    }
  });

  it.each([
    ['deux métiers', [role('EB', 'achats'), role('VX', 'commercial')]],
    ['la direction', DIRECTION],
  ])('R1 - sans société active, aucun menu : %s', async (_cas, roles) => {
    const { nav } = await ouvrir({ societes: LES_DEUX, roles });
    expect(await lireMoi(nav)).toMatchObject({
      societeActive: null,
      menus: [],
    });
  });

  it('R1 - avant le code du téléphone, aucun menu', async () => {
    const personne = await banc.compte({ roles: [role('EB', 'finance')] });
    const nav = await banc.identifier(personne, 'configurer-code');
    expect(await lireMoi(nav)).toMatchObject({
      etape: 'configurer-code',
      langue: null,
      menus: [],
    });
    await banc.configurerCode(personne, nav);
    expect(await lireMoi(nav)).toMatchObject({
      etape: 'connecte',
      menus: ['dossiers', 'achats', 'finance'],
    });
  });

  it.each(LES_DEUX)(
    'R1 - la direction dans %s seulement : aucun menu, nulle part',
    async (societe) => {
      const personne = await banc.compte({ societes: LES_DEUX });
      await insererRole(personne.id, role(societe, 'direction'));
      const nav = await banc.connecter(personne);
      for (const code of LES_DEUX) {
        expect((await activer(nav, code)).menus).toEqual([]);
        expect((await lireMoi(nav)).menus).toEqual([]);
      }
    },
  );

  it('R1 - rôle retiré, changé, rendu : le menu suit à la requête suivante', async () => {
    const { personne, nav } = await ouvrir({ roles: [role('EB', 'achats')] });
    expect((await lireMoi(nav)).menus).toEqual(MENUS_ACHATS);
    for (const [roles, menus] of [
      [[], []],
      [[role('EB', 'station')], ['dossiers', 'stocks', 'qualite']],
      [[role('EB', 'achats')], MENUS_ACHATS],
    ]) {
      expect((await banc.modifier(personne.id, { roles })).status).toBe(200);
      expect((await lireMoi(nav)).menus).toEqual(menus);
    }
  });

  it('R1 - société retirée : ses menus partent', async () => {
    const { personne, nav } = await ouvrir({
      societes: LES_DEUX,
      roles: [role('EB', 'achats'), role('VX', 'commercial')],
    });
    await activer(nav, 'EB');
    const { status } = await banc.modifier(personne.id, { societes: ['VX'] });
    expect(status).toBe(200);
    expect((await lireMoi(nav)).menus).toEqual(MENUS_COMMERCIAL);
  });
});

describe('R2, R3 - le menu n’ouvre rien, et sans rôle il est vide', () => {
  it.each([
    ['une personne ordinaire', false],
    ['un administrateur', true],
  ])('R3 - sans rôle, aucun menu : %s', async (_cas, administrateur) => {
    const { nav } = await ouvrir({ administrateur });
    expect(await lireMoi(nav)).toMatchObject({
      societeActive: 'EB',
      menus: [],
    });
  });

  it('R2, R3 - tous les menus de la direction n’ouvrent pas « Utilisateurs »', async () => {
    const { nav } = await ouvrir({ societes: LES_DEUX, roles: DIRECTION });
    expect((await activer(nav, 'EB')).menus).toEqual(TOUS_LES_MENUS);
    expect((await nav.lire('/utilisateurs')).status).toBe(403);
  });
});

describe('R6 - langue gardée avec le compte', () => {
  const choisir = (nav: Navigateur, corps: object) =>
    nav.appeler('put', '/moi/langue', corps);

  async function choisie(nav: Navigateur, langue: string) {
    const { status, text } = await choisir(nav, { langue });
    expect(status, text).toBe(204);
    expect(text).toBe('');
  }

  it('R6 - vide avant tout choix, puis modifiable', async () => {
    const { nav } = await ouvrir({ societes: LES_DEUX });
    expect((await lireMoi(nav)).langue).toBeNull();
    for (const langue of ['es', 'es', 'fr', 'es']) {
      await choisie(nav, langue);
      expect((await lireMoi(nav)).langue).toBe(langue);
    }
    expect((await activer(nav, 'VX')).langue).toBe('es');
  });

  it('R6 - survit à la déconnexion et suit la personne ailleurs', async () => {
    const { personne, nav } = await ouvrir({});
    const telephone = await banc.connecter(personne);
    await choisie(nav, 'es');
    expect((await lireMoi(telephone)).langue).toBe('es');
    expect((await nav.poster('/deconnexion')).status).toBe(204);
    const retour = await banc.connecter(personne);
    expect((await lireMoi(retour)).langue).toBe('es');
  });

  it('R6 - pour soi seul, même en nommant quelqu’un d’autre', async () => {
    const { nav } = await ouvrir({});
    const autre = await ouvrir({});
    await choisie(autre.nav, 'fr');
    await choisie(nav, 'es');
    await choisir(nav, {
      langue: 'es',
      id: autre.personne.id,
      utilisateurId: autre.personne.id,
    });
    expect((await lireMoi(nav)).langue).toBe('es');
    expect((await lireMoi(autre.nav)).langue).toBe('fr');
  });

  it('R6 - toute autre langue : 400, l’ancienne reste', async () => {
    const { nav } = await ouvrir({});
    await choisie(nav, 'es');
    const statuts: Record<string, number> = {};
    const refuses = [
      { langue: 'en' },
      { langue: 'FR' },
      { langue: 'fr-FR' },
      { langue: '' },
      { langue: null },
      { langue: ['fr'] },
      {},
    ];
    for (const corps of refuses) {
      statuts[JSON.stringify(corps)] = (await choisir(nav, corps)).status;
    }
    expect(statuts).toEqual(
      Object.fromEntries(refuses.map((c) => [JSON.stringify(c), 400])),
    );
    expect((await lireMoi(nav)).langue).toBe('es');
  });

  it('R6 - sans connexion : 401', async () => {
    const { status } = await choisir(banc.navigateur(), { langue: 'es' });
    expect(status).toBe(401);
  });

  it('R6 - code du téléphone à configurer : 403, rien n’est gardé', async () => {
    const personne = await banc.compte({ sensible: true });
    const nav = await banc.identifier(personne, 'configurer-code');
    expect((await choisir(nav, { langue: 'es' })).status).toBe(403);
    await banc.configurerCode(personne, nav);
    expect((await lireMoi(nav)).langue).toBeNull();
  });

  it('R6 - code du téléphone à saisir : refusé, la langue ne change pas', async () => {
    const { personne, nav } = await ouvrir({ sensible: true });
    await choisie(nav, 'fr');
    const voleur = await banc.identifier(personne, 'code');
    expect([401, 403]).toContain(
      (await choisir(voleur, { langue: 'es' })).status,
    );
    expect((await lireMoi(nav)).langue).toBe('fr');
  });

  it('R6 - choisir sa langue ne change pas l’auteur de la dernière modification', async () => {
    const { personne, nav } = await ouvrir({});
    const { status } = await banc.modifier(personne.id, { nom: 'Autre Nom' });
    expect(status).toBe(200);
    const auteur = async () =>
      (
        await banc.base.utilisateur.findUniqueOrThrow({
          where: { id: personne.id },
        })
      ).modifieParId;
    expect(await auteur()).toBe(banc.racine.id);
    await choisie(nav, 'es');
    expect((await lireMoi(nav)).langue).toBe('es');
    expect(await auteur()).toBe(banc.racine.id);
  });

  it('R6 - la base n’accepte que fr, es ou vide', async () => {
    const { id } = await banc.compte();
    const ecrire = (valeur: string) =>
      banc.base.$executeRawUnsafe(
        `UPDATE utilisateur SET langue = ${valeur} WHERE id = '${id}'`,
      );
    for (const valeur of [`'fr'`, `'es'`, 'NULL']) {
      expect(await ecrire(valeur)).toBe(1);
    }
    await expect(ecrire(`'en'`)).rejects.toThrow();
  });
});

describe('R8 - recherche globale', () => {
  /** Début de nom propre à un test : aucune autre donnée ne le porte. */
  const marque = () => `Zq${randomUUID().slice(0, 8)}`;
  const inviter = async (nom: string, societes = ['EB']) =>
    (await banc.inviter({ nom, societes })).personne;
  const chercher = (nav: Navigateur, texte: string) =>
    nav.lire(`/recherche?texte=${encodeURIComponent(texte)}`);

  async function trouver(nav: Navigateur, texte: string) {
    const { status, body, text } = await chercher(nav, texte);
    expect(status, text).toBe(200);
    return body;
  }

  const resultat = ({ id, nom, email }: Personne) => ({
    sorte: 'utilisateur',
    id,
    titre: nom,
    detail: email,
  });

  it('R8 - l’administrateur trouve un compte, sans aucun autre champ', async () => {
    const m = marque();
    const personne = await inviter(`${m} Fictif`, ['VX']);
    await inviter(`${marque()} Fictif`);
    const { nav } = await ouvrir({ administrateur: true, societes: ['EB'] });
    // Il peut ouvrir la fiche, donc la trouver, quelle que soit sa société.
    expect((await nav.lire(`/utilisateurs/${personne.id}`)).status).toBe(200);
    expect(await trouver(nav, m)).toStrictEqual([resultat(personne)]);
  });

  it('R8 - rien trouvé : liste vide', async () => {
    expect(await trouver(await banc.admin(), marque())).toStrictEqual([]);
  });

  it('R8 - sans accent ni majuscule, dans les deux sens', async () => {
    const m = marque();
    const accentue = await inviter(`${m} Zoé Muñoz`);
    const simple = await inviter(`${m} Helene Garcon`);
    const admin = await banc.admin();
    for (const texte of [`${m} zoe munoz`, `${m} ZOÉ MUÑOZ`.toUpperCase()]) {
      expect(await trouver(admin, texte)).toStrictEqual([resultat(accentue)]);
    }
    for (const texte of [`${m} hélène garçon`, `${m} HELENE GARCON`]) {
      expect(await trouver(admin, texte)).toStrictEqual([resultat(simple)]);
    }
  });

  it.each(['%', '_', '\\'])(
    'R8 - « %s » est cherché tel quel',
    async (signe) => {
      const m = marque();
      const vise = await inviter(`${m}${signe}b`);
      await inviter(`${m}ab`);
      expect(await trouver(await banc.admin(), `${m}${signe}b`)).toStrictEqual([
        resultat(vise),
      ]);
    },
  );

  it('R8 - n’importe où dans le nom ou l’e-mail', async () => {
    const m = marque();
    const personne = await inviter(`Zoé ${m} Muñoz`);
    const admin = await banc.admin();
    const debutEmail = personne.email.split('@')[0];
    for (const texte of [
      m,
      `${m.slice(2)} mun`,
      personne.email,
      debutEmail.slice(3),
      debutEmail.toUpperCase(),
    ]) {
      expect(await trouver(admin, texte), texte).toStrictEqual([
        resultat(personne),
      ]);
    }
  });

  it('R8 - un compte désactivé est trouvé aussi', async () => {
    const m = marque();
    const personne = await inviter(`${m} Fictif`);
    const { status } = await banc.modifier(personne.id, { actif: false });
    expect(status).toBe(200);
    expect(await trouver(await banc.admin(), m)).toStrictEqual([
      resultat(personne),
    ]);
  });

  it('R8 - triés par nom puis e-mail', async () => {
    const m = marque();
    const c = await inviter(`${m} C`);
    const jumeaux = [];
    for (let n = 0; n < 4; n++) jumeaux.push(await inviter(`${m} B`));
    const a = await inviter(`${m} A`);
    jumeaux.sort((x, y) => (x.email < y.email ? -1 : 1));
    expect(await trouver(await banc.admin(), m)).toStrictEqual(
      [a, ...jumeaux, c].map(resultat),
    );
  });

  it('R8 - dix résultats au plus, les premiers du tri', async () => {
    const m = marque();
    const personnes: Personne[] = [];
    // Du dernier au premier : l'ordre de création ne donne pas le bon résultat.
    for (let n = 21; n >= 11; n--) personnes.push(await inviter(`${m} ${n}`));
    expect(await trouver(await banc.admin(), m)).toStrictEqual(
      personnes.toReversed().slice(0, 10).map(resultat),
    );
  });

  it('R8 - de 2 à 100 caractères', async () => {
    const long = marque().padEnd(100, 'x');
    const personne = await inviter(long);
    const admin = await banc.admin();
    expect(await trouver(admin, long)).toStrictEqual([resultat(personne)]);
    // Les espaces du bord ne comptent pas.
    expect(await trouver(admin, `  ${long}  `)).toStrictEqual([
      resultat(personne),
    ]);
    expect((await trouver(admin, 'zq')).length).toBeLessThanOrEqual(10);
  });

  it('R8 - texte trop court, trop long, absent ou illisible : 400 pour tous', async () => {
    const { nav } = await ouvrir({});
    const chemins = [
      '/recherche',
      '/recherche?texte=',
      '/recherche?texte=z',
      '/recherche?texte=%20%20',
      '/recherche?texte=%20z%20',
      `/recherche?texte=${'z'.repeat(101)}`,
      '/recherche?texte=zq&texte=zr',
      '/recherche?texte=zq%00',
    ];
    for (const qui of [await banc.admin(), nav]) {
      const statuts: Record<string, number> = {};
      for (const chemin of chemins) {
        statuts[chemin] = (await qui.lire(chemin)).status;
      }
      expect(statuts).toEqual(Object.fromEntries(chemins.map((c) => [c, 400])));
    }
  });

  it('R8 - les accents combinants ne comptent pas dans les 2 caractères', async () => {
    const admin = await banc.admin();
    const statuts: Record<string, number> = {};
    // Échappés : à l'œil, les deux écritures de « é » sont identiques.
    const attendus = {
      '\u0301\u0301': 400,
      'q\u0301': 400,
      '\u00e9q': 200,
      'e\u0301q': 200,
    };
    for (const texte of Object.keys(attendus)) {
      statuts[texte] = (await chercher(admin, texte)).status;
    }
    expect(statuts).toEqual(attendus);
  });

  it.each([
    ['sans rôle', ['EB'], []],
    ['achats EB', ['EB'], [role('EB', 'achats')]],
    ['commercial VX', ['VX'], [role('VX', 'commercial')]],
    ['direction', LES_DEUX, DIRECTION],
  ])(
    'R8 - %s : liste vide, sans dire qu’un résultat existe',
    async (_cas, societes, roles) => {
      const m = marque();
      await inviter(m, societes);
      const { nav } = await ouvrir({ societes, roles });
      if (societes.length > 1) await activer(nav, 'EB');
      expect(await trouver(await banc.admin(), m)).toHaveLength(1);
      const cache = await chercher(nav, m);
      const inconnu = await chercher(nav, marque());
      expect([cache.status, inconnu.status]).toEqual([200, 200]);
      expect(cache.body).toStrictEqual([]);
      expect(cache.text).toBe(inconnu.text);
      expect(Object.keys(cache.headers).toSorted()).toEqual(
        Object.keys(inconnu.headers).toSorted(),
      );
    },
  );

  it('R8 - sans connexion : 401', async () => {
    expect((await chercher(banc.navigateur(), 'zq')).status).toBe(401);
  });

  it('R8 - avant la fin de la connexion : refusé', async () => {
    const personne = await banc.compte({ administrateur: true });
    const nav = await banc.identifier(personne, 'configurer-code');
    expect((await chercher(nav, 'zq')).status).toBe(403);
    await banc.configurerCode(personne, nav);
    const voleur = await banc.identifier(personne, 'code');
    expect([401, 403]).toContain((await chercher(voleur, 'zq')).status);
  });
});
