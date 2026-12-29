import { inspect } from 'node:util';
import { Banc, emailFictif, type RoleAttribue } from './comptes.js';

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

const demande = (champs: object = {}) => ({
  email: emailFictif(),
  nom: 'Agent Fictif',
  societes: ['EB'],
  administrateur: false,
  sensible: false,
  ...champs,
});

const creer = async (champs: object) =>
  (await banc.admin()).poster('/utilisateurs', demande(champs));

describe('R1 - rôles donnés dans une société', () => {
  it('R1 - rendus à la création, dans la fiche et dans la liste, triés', async () => {
    const { personne, corps } = await banc.inviter({
      societes: LES_DEUX,
      roles: [
        role('VX', 'logistique'),
        role('EB', 'station'),
        role('VX', 'commercial'),
        role('EB', 'achats'),
      ],
    });
    const attendus = [
      role('EB', 'achats'),
      role('EB', 'station'),
      role('VX', 'commercial'),
      role('VX', 'logistique'),
    ];
    expect(corps.utilisateur.roles).toStrictEqual(attendus);
    const fiche = await banc.fiche(personne.id);
    expect(fiche.roles).toStrictEqual(attendus);
    const { body } = await (await banc.admin()).lire('/utilisateurs');
    expect(body).toContainEqual(fiche);
  });

  it('R1 - la base refuse deux fois le même rôle', async () => {
    const { id } = await banc.compte({ roles: [role('EB', 'achats')] });
    // Ligne recopiée telle quelle : le test ignore le nom des colonnes.
    const erreur: unknown = await banc.base
      .$executeRawUnsafe(
        `INSERT INTO role_attribue
         SELECT (jsonb_populate_record(NULL::role_attribue, to_jsonb(r)
           || jsonb_build_object('id', gen_random_uuid()))).*
         FROM role_attribue r JOIN appartenance a
           ON to_jsonb(r)::text LIKE '%' || a.id || '%'
         WHERE a.utilisateur_id::text = $1`,
        id,
      )
      .then(
        (lignes) => `${lignes} ligne(s) insérée(s)`,
        (e: unknown) => inspect(e, { depth: null }),
      );
    expect(erreur).toMatch(/23505/);
  });
});

describe('R2, R3 - rôles permis et refusés', () => {
  it.each([
    ['EB', ['achats', 'station', 'qualite', 'logistique', 'finance']],
    ['VX', ['commercial', 'logistique', 'finance']],
  ])('R2 - tous les rôles de %s sont acceptés', async (societe, noms) => {
    const roles = noms.map((nom) => role(societe, nom));
    const { corps } = await banc.inviter({ societes: [societe], roles });
    expect(corps.utilisateur.roles).toHaveLength(noms.length);
    expect(corps.utilisateur.roles).toEqual(expect.arrayContaining(roles));
  });

  it('R3 - la direction se donne pour les deux sociétés', async () => {
    const { corps } = await banc.inviter({
      societes: LES_DEUX,
      roles: DIRECTION.toReversed(),
    });
    expect(corps.utilisateur.roles).toStrictEqual(DIRECTION);
  });

  const REFUS: [string, string[], unknown][] = [
    ['commercial chez EB', LES_DEUX, [role('EB', 'commercial')]],
    ['achats chez VX', LES_DEUX, [role('VX', 'achats')]],
    ['station chez VX', LES_DEUX, [role('VX', 'station')]],
    ['qualité chez VX', LES_DEUX, [role('VX', 'qualite')]],
    [
      'un bon et un mauvais',
      LES_DEUX,
      [role('EB', 'achats'), role('VX', 'achats')],
    ],
    ['société absente du compte', ['EB'], [role('VX', 'finance')]],
    ['doublon', ['EB'], [role('EB', 'achats'), role('EB', 'achats')]],
    ['direction chez EB seulement', LES_DEUX, [role('EB', 'direction')]],
    ['direction chez VX seulement', LES_DEUX, [role('VX', 'direction')]],
    ['direction sans être dans les deux', ['EB'], DIRECTION],
    ['direction dans sa seule société', ['EB'], [role('EB', 'direction')]],
    [
      'R12, direction avec qualité',
      LES_DEUX,
      [...DIRECTION, role('EB', 'qualite')],
    ],
    [
      'R12, direction avec qualité et un autre rôle',
      LES_DEUX,
      [role('EB', 'qualite'), role('VX', 'commercial'), ...DIRECTION],
    ],
    ['rôle inconnu', ['EB'], [role('EB', 'patron')]],
    ['société inconnue', ['EB'], [role('ZZ', 'achats')]],
    ['rôle sans société', ['EB'], [{ role: 'achats' }]],
    ['noms seuls', ['EB'], ['achats']],
  ];

  it.each(REFUS)(
    'R2, R3 - création refusée par 400 : %s',
    async (_cas, societes, roles) => {
      const corps = demande({ societes, roles });
      const admin = await banc.admin();
      expect((await admin.poster('/utilisateurs', corps)).status).toBe(400);
      const { body } = await admin.lire('/utilisateurs');
      expect((body as any[]).some((u) => u.email === corps.email)).toBe(false);
    },
  );

  it.each(REFUS)(
    'R2, R3 - modification refusée par 400, sans rien changer : %s',
    async (_cas, societes, roles) => {
      const { personne } = await banc.inviter({
        societes,
        roles: [role('EB', 'station')],
      });
      const avant = await banc.fiche(personne.id);
      const { status } = await banc.modifier(personne.id, {
        nom: 'Nom Glissé',
        roles,
      });
      expect(status).toBe(400);
      expect(await banc.fiche(personne.id)).toEqual(avant);
    },
  );
});

describe('Modifier les rôles', () => {
  const inviter = async (societes: string[], roles: RoleAttribue[]) =>
    (await banc.inviter({ societes, roles })).personne.id;

  /** Modifie, vérifie la réponse et la fiche relue, rend la fiche. */
  async function modifier(id: string, champs: object) {
    const reponse = await banc.modifier(id, champs);
    expect(reponse.status, reponse.text).toBe(200);
    expect(await banc.fiche(id)).toEqual(reponse.body);
    return reponse.body;
  }

  it('R1 - « roles » remplace tout, une liste vide retire tout', async () => {
    const id = await inviter(LES_DEUX, [
      role('EB', 'achats'),
      role('VX', 'commercial'),
    ]);
    const nouveaux = [role('EB', 'achats'), role('EB', 'qualite')];
    expect((await modifier(id, { roles: nouveaux })).roles).toStrictEqual(
      nouveaux,
    );
    expect((await modifier(id, { roles: [] })).roles).toStrictEqual([]);
  });

  it('R1 - sans « societes » ni « roles », les rôles ne changent pas', async () => {
    const roles = [role('EB', 'achats'), role('VX', 'logistique')];
    const id = await inviter(LES_DEUX, roles);
    const fiche = await modifier(id, { nom: 'Autre Nom' });
    expect(fiche).toMatchObject({ nom: 'Autre Nom', roles });
  });

  it('R1 - retirer une société retire ses rôles, et eux seuls', async () => {
    const id = await inviter(LES_DEUX, [
      role('EB', 'achats'),
      role('VX', 'commercial'),
    ]);
    const restants = [role('VX', 'commercial')];
    expect((await modifier(id, { societes: ['VX'] })).roles).toStrictEqual(
      restants,
    );
    // La société rendue ne ramène pas les anciens rôles.
    expect((await modifier(id, { societes: LES_DEUX })).roles).toStrictEqual(
      restants,
    );
  });

  it('R3 - retirer une société retire la direction des deux côtés', async () => {
    const id = await inviter(LES_DEUX, DIRECTION);
    const fiche = await modifier(id, { societes: ['EB'] });
    expect(fiche).toMatchObject({ societes: ['EB'], roles: [] });
  });

  const QUALITE = [role('EB', 'qualite')];

  it.each([
    ['qualité ajoutée à un compte direction', DIRECTION],
    ['direction ajoutée à un compte qualité', QUALITE],
  ])('R12 - %s : 400, sans rien changer', async (_cas, depart) => {
    const id = await inviter(LES_DEUX, depart);
    const avant = await banc.fiche(id);
    const { status } = await banc.modifier(id, {
      nom: 'Nom Glissé',
      roles: [...DIRECTION, ...QUALITE],
    });
    expect(status).toBe(400);
    expect(await banc.fiche(id)).toEqual(avant);
  });

  it('R12 - société et direction ajoutées à un compte qualité : 400, sans rien changer', async () => {
    const id = await inviter(['EB'], QUALITE);
    const avant = await banc.fiche(id);
    const { status } = await banc.modifier(id, {
      societes: LES_DEUX,
      roles: [...QUALITE, ...DIRECTION],
    });
    expect(status).toBe(400);
    expect(await banc.fiche(id)).toEqual(avant);
  });

  it.each([
    ['qualité à direction', QUALITE, DIRECTION],
    ['direction à qualité', DIRECTION, QUALITE],
  ])(
    'R12 - passer de %s en un seul envoi est accepté',
    async (_cas, depart, arrivee) => {
      const id = await inviter(LES_DEUX, depart);
      const fiche = await modifier(id, { roles: arrivee });
      expect(fiche.roles).toStrictEqual(arrivee);
    },
  );

  it('R2 - société et rôle ajoutés ensemble', async () => {
    const id = await inviter(['EB'], []);
    const roles = [role('VX', 'commercial')];
    const fiche = await modifier(id, { societes: LES_DEUX, roles });
    expect(fiche.roles).toStrictEqual(roles);
  });

  it('R2 - un rôle dans la société retirée au même moment est refusé', async () => {
    const id = await inviter(LES_DEUX, [role('EB', 'achats')]);
    const avant = await banc.fiche(id);
    const { status } = await banc.modifier(id, {
      societes: ['VX'],
      roles: [role('EB', 'achats')],
    });
    expect(status).toBe(400);
    expect(await banc.fiche(id)).toEqual(avant);
  });

  it('ARC-02 - version dépassée ou demande rejouée : 409, rôles inchangés', async () => {
    const id = await inviter(['EB'], []);
    const { version } = await banc.fiche(id);
    const admin = await banc.admin();
    const envoyer = (nom: string) =>
      admin.appeler('patch', `/utilisateurs/${id}`, {
        version,
        roles: [role('EB', nom)],
      });
    const premiere = await envoyer('achats');
    expect(premiere.status).toBe(200);
    expect(premiere.body.version).toBeGreaterThan(version);
    expect((await envoyer('achats')).status).toBe(409);
    expect((await envoyer('station')).status).toBe(409);
    expect((await banc.fiche(id)).roles).toStrictEqual([role('EB', 'achats')]);
  });

  it('ARC-02 - deux changements de rôles simultanés : un seul passe', async () => {
    const id = await inviter(['EB'], []);
    const { version } = await banc.fiche(id);
    const admin = await banc.admin();
    const reponses = await Promise.all(
      ['achats', 'station'].map((nom) =>
        admin.appeler('patch', `/utilisateurs/${id}`, {
          version,
          roles: [role('EB', nom)],
        }),
      ),
    );
    expect(reponses.map((r) => r.status).toSorted((a, b) => a - b)).toEqual([
      200, 409,
    ]);
    const gagnante = reponses.find((r) => r.status === 200)!;
    expect(gagnante.body.roles).toHaveLength(1);
    expect(await banc.fiche(id)).toEqual(gagnante.body);
  });

  it.each([
    ['commercial', ['VX'], [role('VX', 'commercial')]],
    ['direction', LES_DEUX, DIRECTION],
  ])(
    'R4 - un rôle métier (%s) ne permet pas de donner des rôles',
    async (_cas, societes, roles) => {
      const personne = await banc.compte({ societes, roles });
      const nav = await banc.connecter(personne);
      const avant = await banc.fiche(personne.id);
      const statuts = [
        await nav.lire('/utilisateurs'),
        await nav.poster('/utilisateurs', demande({ roles: [] })),
        await nav.appeler('patch', `/utilisateurs/${personne.id}`, {
          version: avant.version,
          roles: [],
        }),
      ].map((r) => r.status);
      expect(statuts).toEqual([403, 403, 403]);
      expect(await banc.fiche(personne.id)).toEqual(avant);
    },
  );
});

describe('R11 - direction et finance sont toujours sensibles', () => {
  const SENSIBLES: [string, string[], RoleAttribue[]][] = [
    ['finance EB', ['EB'], [role('EB', 'finance')]],
    ['finance VX', ['VX'], [role('VX', 'finance')]],
    ['direction', LES_DEUX, DIRECTION],
  ];

  it.each(SENSIBLES)(
    'R11 - %s : « sensible: false » est corrigé à la création',
    async (_cas, societes, roles) => {
      const reponse = await creer({ societes, roles, sensible: false });
      expect(reponse.status, reponse.text).toBe(201);
      expect(reponse.body.utilisateur.sensible).toBe(true);
    },
  );

  it.each(SENSIBLES)(
    'R11 - %s : corrigé aussi à la modification',
    async (_cas, societes, roles) => {
      const { personne, corps } = await banc.inviter({ societes });
      expect(corps.utilisateur.sensible).toBe(false);
      const donne = await banc.modifier(personne.id, { roles });
      expect(donne.status, donne.text).toBe(200);
      expect(donne.body.sensible).toBe(true);
      // Le rôle déjà en place compte autant que celui de la demande.
      const force = await banc.modifier(personne.id, { sensible: false });
      expect(force.status).toBe(200);
      expect(force.body.sensible).toBe(true);
    },
  );

  it('R11 - les autres rôles ne rendent pas sensible', async () => {
    const { corps } = await banc.inviter({
      societes: LES_DEUX,
      roles: [role('EB', 'achats'), role('VX', 'commercial')],
    });
    expect(corps.utilisateur.sensible).toBe(false);
  });

  it('R11 - finance retirée, le compte peut redevenir ordinaire', async () => {
    const { personne } = await banc.inviter({ roles: [role('EB', 'finance')] });
    const { status, body } = await banc.modifier(personne.id, {
      roles: [],
      sensible: false,
    });
    expect(status).toBe(200);
    expect(body).toMatchObject({ roles: [], sensible: false });
  });
});
