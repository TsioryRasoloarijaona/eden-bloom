import {
  Banc,
  ID_INCONNU,
  type Navigateur,
  type RoleAttribue,
} from './comptes.js';
import { FRANCHI, routesEssai, SONDE } from './routes-essai.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir(routesEssai);
});
afterAll(() => banc?.fermer());

const role = (societe: string, nom: string): RoleAttribue => ({
  societe,
  role: nom,
});
const DIRECTION = [role('EB', 'direction'), role('VX', 'direction')];
const LES_DEUX = ['EB', 'VX'];

const ouvrir = async (demande: Parameters<Banc['compte']>[0]) => {
  const personne = await banc.compte(demande);
  return { personne, nav: await banc.connecter(personne) };
};

async function activer(nav: Navigateur, code: string) {
  const reponse = await nav.appeler('put', '/moi/societe', { code });
  expect(reponse.status, reponse.text).toBe(200);
  return reponse.body;
}

const droitsLus = async (nav: Navigateur) => {
  const { status, body } = await nav.lire('/moi');
  expect(status).toBe(200);
  return body.droits;
};

const ROUTES_A_DROIT = [
  ['get', '/essai/droits/prix-producteur', 'prix-producteur'],
  ['get', '/essai/droits/prix-intersocietes', 'prix-intersocietes'],
  ['get', '/essai/droits/prix-client', 'prix-client'],
  ['get', '/essai/droits/vue-consolidee', 'vue-consolidee'],
  ['post', '/essai/lots/lot-fictif/liberer', 'liberer-lot'],
] as const;

/** Droits qui ouvrent réellement une route ; tout autre refus que 403 échoue. */
async function droitsExerces(nav: Navigateur) {
  const ouverts: string[] = [];
  for (const [methode, chemin, droit] of ROUTES_A_DROIT) {
    const { status } = await nav.appeler(methode, chemin);
    expect([200, 403], chemin).toContain(status);
    if (status === 200) ouverts.push(droit);
  }
  return ouverts.toSorted();
}

describe('R6 - qui voit quel prix, par l’API', () => {
  const PRIX = {
    producteur: { prixProducteur: '0.4537' },
    intersocietes: { prixIntersocietes: '0.6212' },
    client: { prixClient: '1.1234' },
  };

  it.each([
    ['EB', 'achats', ['prix-producteur'], PRIX.producteur],
    [
      'EB',
      'finance',
      ['prix-intersocietes', 'prix-producteur'],
      { ...PRIX.producteur, ...PRIX.intersocietes },
    ],
    ['EB', 'logistique', ['prix-intersocietes'], PRIX.intersocietes],
    ['EB', 'station', [], {}],
    ['EB', 'qualite', ['liberer-lot'], {}],
    [
      'VX',
      'commercial',
      ['prix-client', 'prix-intersocietes'],
      { ...PRIX.intersocietes, ...PRIX.client },
    ],
    [
      'VX',
      'finance',
      ['prix-client', 'prix-intersocietes'],
      { ...PRIX.intersocietes, ...PRIX.client },
    ],
    ['VX', 'logistique', [], {}],
  ])('R6, R7, R12, T08 - %s %s', async (societe, nom, droits, prix) => {
    const { nav } = await ouvrir({
      societes: [societe],
      roles: [role(societe, nom)],
    });
    expect(await droitsLus(nav)).toEqual(droits);
    expect(await droitsExerces(nav)).toEqual(droits);

    const reponse = await nav.lire('/essai/prix');
    expect(reponse.status).toBe(200);
    expect(reponse.body).toStrictEqual({
      ref: 'A',
      ...prix,
      lignes: [{ ref: 'B', ...prix }],
    });
  });

  it('R3, R6, R12 - la direction lit tout depuis les deux sociétés, sans libérer de lot', async () => {
    const { nav } = await ouvrir({ societes: LES_DEUX, roles: DIRECTION });
    const droits = [
      'prix-client',
      'prix-intersocietes',
      'prix-producteur',
      'vue-consolidee',
    ];
    for (const code of LES_DEUX) {
      expect((await activer(nav, code)).droits).toEqual(droits);
      expect(await droitsExerces(nav)).toEqual(droits);
      expect((await nav.lire('/essai/prix')).body).toMatchObject({
        ...PRIX.producteur,
        ...PRIX.intersocietes,
        ...PRIX.client,
        marge: '0.6697',
      });
    }
  });
});

describe('R4 - sans rôle, aucun droit', () => {
  it.each([
    ['une personne ordinaire', false],
    ['un administrateur', true],
  ])('R4, R12 - %s', async (_cas, administrateur) => {
    const { nav } = await ouvrir({ administrateur });
    expect(await droitsLus(nav)).toEqual([]);
    expect(await droitsExerces(nav)).toEqual([]);
    expect((await nav.lire('/essai/prix')).body).toStrictEqual({
      ref: 'A',
      lignes: [{ ref: 'B' }],
    });
  });

  it('R4 - un administrateur garde les droits de ses rôles, pas plus', async () => {
    const { nav } = await ouvrir({
      administrateur: true,
      roles: [role('EB', 'achats')],
    });
    expect(await droitsLus(nav)).toEqual(['prix-producteur']);
    expect(await droitsExerces(nav)).toEqual(['prix-producteur']);
  });
});

describe('R5 - les droits suivent la société active', () => {
  const DOUBLE = {
    societes: LES_DEUX,
    roles: [
      role('EB', 'achats'),
      role('EB', 'qualite'),
      role('VX', 'commercial'),
    ],
  };

  it('R1, R5 - additionnés dans une société, jamais d’une société à l’autre', async () => {
    const { nav } = await ouvrir(DOUBLE);
    const attendus = {
      EB: ['liberer-lot', 'prix-producteur'],
      VX: ['prix-client', 'prix-intersocietes'],
    };
    for (const code of ['EB', 'VX', 'EB'] as const) {
      const choix = await activer(nav, code);
      expect(choix.droits).toEqual(attendus[code]);
      expect((await nav.lire('/moi')).body).toEqual(choix);
      expect(await droitsExerces(nav)).toEqual(attendus[code]);
    }
  });

  it.each([
    ['deux métiers', DOUBLE],
    ['la direction', { societes: LES_DEUX, roles: DIRECTION }],
  ])('R5 - sans société active, aucun droit : %s', async (_cas, demande) => {
    const { nav } = await ouvrir(demande);
    const { body } = await nav.lire('/moi');
    expect(body.societeActive).toBeNull();
    expect(body.droits).toEqual([]);
    expect(await droitsExerces(nav)).toEqual([]);
    expect((await nav.lire('/essai/pieces/piece-eb')).status).toBe(404);
  });

  it('R5, R11 - aucun droit avant le code du téléphone', async () => {
    const personne = await banc.compte({ roles: [role('EB', 'finance')] });
    const nav = await banc.identifier(personne, 'configurer-code');
    expect(await droitsLus(nav)).toEqual([]);
    expect(await droitsExerces(nav)).toEqual([]);
    expect((await nav.lire('/essai/connecte')).status).toBe(403);
  });
});

describe('R8 - 404 pour la pièce d’ailleurs, 403 pour l’action interdite', () => {
  it('R8 - la pièce d’une autre société est introuvable, comme une inconnue', async () => {
    const { nav } = await ouvrir({
      societes: ['VX'],
      roles: [role('VX', 'commercial')],
    });
    expect((await nav.lire('/essai/pieces/piece-vx')).status).toBe(200);
    const ailleurs = await nav.lire('/essai/pieces/piece-eb');
    const inconnue = await nav.lire('/essai/pieces/piece-inconnue');
    expect(ailleurs.status).toBe(404);
    expect(ailleurs.body).toEqual(inconnue.body);
  });

  it('R5, R8 - appartenir aux deux sociétés n’ouvre que la société active', async () => {
    const { nav } = await ouvrir({
      societes: LES_DEUX,
      roles: [role('EB', 'achats'), role('VX', 'commercial')],
    });
    await activer(nav, 'EB');
    expect((await nav.lire('/essai/pieces/piece-eb')).status).toBe(200);
    expect((await nav.lire('/essai/pieces/piece-vx')).status).toBe(404);
  });

  it('R3, R5 - la direction lit les deux à la fois', async () => {
    const { nav } = await ouvrir({ societes: LES_DEUX, roles: DIRECTION });
    await activer(nav, 'EB');
    expect((await nav.lire('/essai/pieces/piece-eb')).status).toBe(200);
    expect((await nav.lire('/essai/pieces/piece-vx')).status).toBe(200);
  });
});

describe('R10 - un changement de rôle agit à la requête suivante', () => {
  it('R10 - rôle retiré : 403 aussitôt, la session reste ouverte', async () => {
    const { personne, nav } = await ouvrir({ roles: [role('EB', 'qualite')] });
    const liberer = async () =>
      (await nav.poster('/essai/lots/lot-fictif/liberer')).status;
    expect(await liberer()).toBe(200);

    expect((await banc.modifier(personne.id, { roles: [] })).status).toBe(200);
    expect(await liberer()).toBe(403);
    expect(await droitsLus(nav)).toEqual([]);

    const retour = { roles: [role('EB', 'qualite')] };
    expect((await banc.modifier(personne.id, retour)).status).toBe(200);
    expect(await liberer()).toBe(200);
  });

  it('R10 - société retirée : ses droits partent, la session reste ouverte', async () => {
    const { personne, nav } = await ouvrir({
      societes: LES_DEUX,
      roles: [role('EB', 'achats'), role('VX', 'commercial')],
    });
    await activer(nav, 'EB');
    const { status } = await banc.modifier(personne.id, { societes: ['VX'] });
    expect(status).toBe(200);
    expect(await droitsLus(nav)).toEqual(['prix-client', 'prix-intersocietes']);
    expect((await nav.lire('/essai/droits/prix-producteur')).status).toBe(403);
  });

  it('R10, R11 - finance donnée en cours de session : le code est exigé d’abord', async () => {
    const { personne, nav } = await ouvrir({ roles: [role('EB', 'achats')] });
    const roles = [role('EB', 'finance')];
    expect((await banc.modifier(personne.id, { roles })).status).toBe(200);
    const { body } = await nav.lire('/moi');
    expect(body).toMatchObject({ etape: 'configurer-code', droits: [] });
    expect(await droitsExerces(nav)).toEqual([]);
  });
});

describe('Rôles écrits directement en base, sans passer par l’API', () => {
  async function insererRole(id: string, { societe, role: nom }: RoleAttribue) {
    const lignes = await banc.base.$executeRaw`
      INSERT INTO role_attribue (id, appartenance_id, role)
      SELECT gen_random_uuid(), a.id, ${nom}::role
      FROM appartenance a JOIN societe s ON s.id = a.societe_id
      WHERE a.utilisateur_id = ${id}::uuid AND s.code::text = ${societe}`;
    expect(lignes).toBe(1);
  }

  it.each([
    ['finance EB', ['EB'], [role('EB', 'finance')]],
    ['finance VX', ['VX'], [role('VX', 'finance')]],
    ['direction', LES_DEUX, DIRECTION],
  ])(
    'R11 - %s avec sensible=false : le code reste exigé',
    async (_cas, societes, roles) => {
      const personne = await banc.compte({ societes });
      for (const r of roles) await insererRole(personne.id, r);
      const enBase = await banc.base.utilisateur.findUniqueOrThrow({
        where: { id: personne.id },
      });
      expect(enBase.sensible).toBe(false);

      const nav = await banc.identifier(personne, 'configurer-code');
      expect((await nav.lire('/moi')).body).toMatchObject({
        sensible: true,
        etape: 'configurer-code',
        droits: [],
      });
      expect((await nav.lire('/essai/connecte')).status).toBe(403);
    },
  );

  it('R12 - direction et qualité cumulées : la lecture reste, aucun lot libéré', async () => {
    const personne = await banc.compte({
      societes: LES_DEUX,
      roles: DIRECTION,
    });
    await insererRole(personne.id, role('EB', 'qualite'));
    const nav = await banc.connecter(personne);
    const lecture = [
      'prix-client',
      'prix-intersocietes',
      'prix-producteur',
      'vue-consolidee',
    ];
    for (const code of LES_DEUX) {
      expect((await activer(nav, code)).droits).toEqual(lecture);
      expect(await droitsLus(nav)).toEqual(lecture);
      const { status } = await nav.poster('/essai/lots/lot-fictif/liberer');
      expect(status).toBe(403);
      expect(await droitsExerces(nav)).toEqual(lecture);
    }
  });

  it.each([
    ['membre d’EB seulement', ['EB']],
    ['membre des deux', LES_DEUX],
  ])(
    'R3, R8 - direction dans EB seulement, %s : rien de plus',
    async (_cas, societes) => {
      const personne = await banc.compte({ societes });
      await insererRole(personne.id, role('EB', 'direction'));
      const nav = await banc.connecter(personne);
      await activer(nav, 'EB');
      expect((await nav.lire('/essai/pieces/piece-eb')).status).toBe(200);
      expect((await nav.lire('/essai/pieces/piece-vx')).status).toBe(404);
      expect(await droitsLus(nav)).toEqual([]);
      expect(await droitsExerces(nav)).toEqual([]);
    },
  );
});

describe('R9 - chaque route déclare son droit', () => {
  interface Couche {
    route?: { path: string | string[]; methods: Record<string, boolean> };
  }
  type Methode = Parameters<Navigateur['appeler']>[0];
  type Route = { methode: Methode; chemin: string; nom: string };

  /** Les routes réellement enregistrées dans Express, pas une liste écrite. */
  function routesEnregistrees(): Route[] {
    const express = banc.app.getHttpAdapter().getInstance() as {
      router: { stack: Couche[] };
    };
    return express.router.stack.flatMap(({ route }) =>
      route
        ? [route.path].flat().flatMap((chemin) =>
            Object.keys(route.methods).map((methode) => ({
              methode: methode as Methode,
              chemin: chemin.replace(/:\w+/g, ID_INCONNU),
              nom: `${methode} ${chemin}`,
            })),
          )
        : [],
    );
  }

  const estEssai = ({ chemin }: Route) => chemin.startsWith('/essai');
  /** Ouvertes à tous ou à toute personne connectée : liste fermée de la spécification. */
  const SANS_DROIT =
    /^\/(health|openapi\.json|connexion|activation|deconnexion|moi|recherche)(\/|$)/;

  /** Noms des routes dont les gardes laissent passer. La route ne s'exécute pas. */
  async function franchies(nav: Navigateur, routes: Route[]) {
    const noms: string[] = [];
    for (const { methode, chemin, nom } of routes) {
      const reponse = await nav.appeler(methode, chemin, undefined, {
        [SONDE]: '1',
      });
      if (reponse.headers[FRANCHI]) noms.push(nom);
    }
    return noms;
  }

  it('R9 - le parcours voit les vraies routes', () => {
    const noms = routesEnregistrees().map(({ nom }) => nom);
    expect(noms).toEqual(
      expect.arrayContaining([
        'get /moi',
        'patch /utilisateurs/:id',
        'get /societes',
        'get /essai/oubliee',
      ]),
    );
  });

  it('R9 - une route sans déclaration est refusée à tous', async () => {
    const chemin = '/essai/oubliee';
    expect((await banc.navigateur().lire(chemin)).status).toBe(401);
    const { nav: ordinaire } = await ouvrir({});
    expect((await ordinaire.lire(chemin)).status).toBe(403);
    expect((await (await banc.admin()).lire(chemin)).status).toBe(403);
    const { nav: direction } = await ouvrir({
      societes: LES_DEUX,
      roles: DIRECTION,
    });
    await activer(direction, 'EB');
    expect((await direction.lire(chemin)).status).toBe(403);
  });

  it('R9 - toutes les routes : seule celle d’essai oubliée n’ouvre à personne', async () => {
    const metiers = await ouvrir({
      societes: LES_DEUX,
      administrateur: true,
      roles: [
        ...['achats', 'station', 'qualite', 'logistique', 'finance'].map((r) =>
          role('EB', r),
        ),
        ...['commercial', 'logistique', 'finance'].map((r) => role('VX', r)),
      ],
    });
    const direction = await ouvrir({ societes: LES_DEUX, roles: DIRECTION });
    const routes = routesEnregistrees();
    const ouvertes = new Set<string>();
    for (const { nav } of [metiers, direction]) {
      for (const code of LES_DEUX) {
        await activer(nav, code);
        for (const nom of await franchies(nav, routes)) ouvertes.add(nom);
      }
    }
    // Celles-ci ont leur propre contrôle, ou sont servies sans garde.
    const aPart = ['post /connexion/code', 'get /openapi.json'];
    const fermees = routes
      .map(({ nom }) => nom)
      .filter((nom) => !ouvertes.has(nom) && !aPart.includes(nom));
    expect(fermees).toEqual(['get /essai/oubliee']);
  });

  it('R4, R9 - toutes les routes : sans rôle, rien d’autre que son propre compte', async () => {
    const { nav } = await ouvrir({});
    const vraies = routesEnregistrees().filter((r) => !estEssai(r));
    const indues = (await franchies(nav, vraies)).filter(
      (nom) => !SANS_DROIT.test(nom.split(' ')[1]),
    );
    expect(indues).toEqual([]);
  });

  it('R9 - @Connecte ouvre à toute personne connectée, elle seule', async () => {
    const { nav } = await ouvrir({});
    expect((await nav.lire('/essai/connecte')).status).toBe(200);
    const anonyme = banc.navigateur();
    expect((await anonyme.lire('/essai/connecte')).status).toBe(401);
    expect((await nav.poster('/deconnexion')).status).toBe(204);
  });

  it('R9 - un droit sur la classe et un autre sur la méthode : les deux sont exigés', async () => {
    const statuts: Record<string, number> = {};
    for (const nom of ['achats', 'logistique', 'finance']) {
      const { nav } = await ouvrir({ roles: [role('EB', nom)] });
      statuts[nom] = (await nav.lire('/essai-double')).status;
    }
    // Achats n'a que celui de la classe, logistique que celui de la méthode.
    expect(statuts).toEqual({ achats: 403, logistique: 403, finance: 200 });
  });

  it('R9 - un droit déclaré sur tout un contrôleur vaut pour ses routes', async () => {
    const achats = await ouvrir({ roles: [role('EB', 'achats')] });
    const station = await ouvrir({ roles: [role('EB', 'station')] });
    expect((await achats.nav.lire('/essai-classe')).status).toBe(200);
    expect((await station.nav.lire('/essai-classe')).status).toBe(403);
    expect((await banc.navigateur().lire('/essai-classe')).status).toBe(401);
  });
});
