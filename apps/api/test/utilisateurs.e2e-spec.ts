import { inspect } from 'node:util';
import {
  Banc,
  emailFictif,
  estDeTest,
  ID_INCONNU,
  MOT_DE_PASSE,
  type Personne,
} from './comptes.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

const demande = (champs: object = {}) => ({
  email: emailFictif(),
  nom: 'Agent Fictif',
  societes: ['EB'],
  administrateur: false,
  sensible: false,
  ...champs,
});

const existe = async (email: string) =>
  ((await (await banc.admin()).lire('/utilisateurs')).body as any[]).some(
    (u) => u.email.toLowerCase() === email.toLowerCase(),
  );

describe('Comptes', () => {
  it('R5 - la création rend la fiche, sans plus de champs que prévu', async () => {
    const { personne, corps } = await banc.inviter({
      nom: 'Amina Fictive',
      societes: ['EB', 'VX'],
      sensible: true,
    });
    expect(Object.keys(corps).toSorted()).toEqual([
      'expireLe',
      'lienActivation',
      'utilisateur',
    ]);
    const { societes, ...reste } = corps.utilisateur;
    expect(reste).toEqual({
      id: personne.id,
      email: personne.email,
      nom: 'Amina Fictive',
      actif: true,
      administrateur: false,
      sensible: true,
      codeConfigure: false,
      roles: [],
      version: expect.any(Number),
    });
    expect(societes.toSorted()).toEqual(['EB', 'VX']);

    const { body: liste } = await (await banc.admin()).lire('/utilisateurs');
    const fiche = await banc.fiche(personne.id);
    expect(liste).toContainEqual(fiche);
    expect(fiche).toEqual(corps.utilisateur);
  });

  it('codeConfigure passe à vrai une fois le code confirmé', async () => {
    const personne = await banc.compte({ sensible: true });
    expect((await banc.fiche(personne.id)).codeConfigure).toBe(false);
    await banc.connecter(personne);
    expect((await banc.fiche(personne.id)).codeConfigure).toBe(true);
  });

  it('§14 - un e-mail déjà pris est refusé par 409, majuscules ou non', async () => {
    const { email } = await banc.compte();
    const admin = await banc.admin();
    for (const pris of [email, email.toUpperCase()]) {
      const reponse = await admin.poster(
        '/utilisateurs',
        demande({ email: pris }),
      );
      expect(reponse.status).toBe(409);
    }
  });

  it('§14 - deux créations simultanées du même e-mail : une seule passe', async () => {
    const admin = await banc.admin();
    const corps = demande();
    const statuts = (
      await Promise.all([
        admin.poster('/utilisateurs', corps),
        admin.poster('/utilisateurs', {
          ...corps,
          email: corps.email.toUpperCase(),
        }),
      ])
    ).map((r) => r.status);
    expect(statuts.toSorted((a, b) => a - b)).toEqual([201, 409]);
  });

  it('§14 - prendre l’e-mail d’un autre en modifiant est refusé', async () => {
    const a = await banc.compte();
    const b = await banc.compte();
    const { status } = await banc.modifier(b.id, {
      email: a.email.toUpperCase(),
    });
    expect([400, 409]).toContain(status);
    expect((await banc.fiche(b.id)).email).toBe(b.email);
  });

  it.each([
    ['e-mail illisible', { email: 'pas-un-email' }],
    ['e-mail absent', { email: undefined }],
    ['nom vide', { nom: '' }],
    ['administrateur d’un autre type', { administrateur: 'oui' }],
  ])('saisie refusée par 400 : %s', async (_cas, champs) => {
    const reponse = await (
      await banc.admin()
    ).poster('/utilisateurs', demande(champs));
    expect(reponse.status).toBe(400);
  });

  it('identifiant inconnu : 404', async () => {
    const admin = await banc.admin();
    const chemin = `/utilisateurs/${ID_INCONNU}`;
    expect((await admin.lire(chemin)).status).toBe(404);
    expect(
      (await admin.appeler('patch', chemin, { version: 1, nom: 'X' })).status,
    ).toBe(404);
    expect((await admin.poster(`${chemin}/reinitialiser-code`)).status).toBe(
      404,
    );
    expect([400, 404]).toContain(
      (await admin.lire('/utilisateurs/pas-un-uuid')).status,
    );
  });

  it('ARC-02 - une version dépassée est refusée par 409, sans rien changer', async () => {
    const { id } = await banc.compte();
    const { version } = await banc.fiche(id);
    const admin = await banc.admin();
    const modifier = (champs: object) =>
      admin.appeler('patch', `/utilisateurs/${id}`, champs);

    const premiere = await modifier({ version, nom: 'Premier Nom' });
    expect(premiere.status).toBe(200);
    expect(premiere.body).toMatchObject({ id, nom: 'Premier Nom' });
    expect(premiere.body.version).toBeGreaterThan(version);

    expect((await modifier({ version, nom: 'Second Nom' })).status).toBe(409);
    expect((await modifier({ nom: 'Sans Version' })).status).toBe(400);
    expect(await banc.fiche(id)).toEqual(premiere.body);
  });

  it('ARC-02 - deux modifications simultanées : une seule passe', async () => {
    const { id } = await banc.compte();
    const { version } = await banc.fiche(id);
    const admin = await banc.admin();
    const statuts = (
      await Promise.all(
        ['Nom Un', 'Nom Deux'].map((nom) =>
          admin.appeler('patch', `/utilisateurs/${id}`, { version, nom }),
        ),
      )
    ).map((r) => r.status);
    expect(statuts.toSorted((a, b) => a - b)).toEqual([200, 409]);
  });

  it('un mot de passe glissé dans une modification reste sans effet', async () => {
    const personne = await banc.compte();
    const { status } = await banc.modifier(personne.id, {
      nom: 'Nom Fictif',
      motDePasse: 'Mot-de-passe-glisse',
    });
    expect([200, 400]).toContain(status);
    const reponse = await banc.navigateur().poster('/connexion', {
      email: personne.email,
      motDePasse: MOT_DE_PASSE,
    });
    expect(reponse.status).toBe(200);
  });

  it('R10 - un compte ne se supprime pas', async () => {
    const { id } = await banc.compte();
    const avant = await banc.fiche(id);
    const { status } = await (
      await banc.admin()
    ).appeler('delete', `/utilisateurs/${id}`);
    expect([404, 405]).toContain(status);
    expect(await banc.fiche(id)).toEqual(avant);
  });
});

describe('R2 - une ou deux sociétés', () => {
  const INVALIDES: [string, unknown][] = [
    ['aucune', []],
    ['absente', undefined],
    ['deux fois la même', ['EB', 'EB']],
    ['inconnue', ['ZZ']],
    ['une bonne et une inconnue', ['EB', 'ZZ']],
  ];

  it.each(INVALIDES)('R2 - création refusée : %s', async (_cas, societes) => {
    const corps = demande({ societes });
    const reponse = await (await banc.admin()).poster('/utilisateurs', corps);
    expect(reponse.status).toBe(400);
    expect(await existe(corps.email)).toBe(false);
  });

  it.each(INVALIDES.filter(([cas]) => cas !== 'absente'))(
    'R2 - modification refusée : %s',
    async (_cas, societes) => {
      const { id } = await banc.compte({ societes: ['VX'] });
      expect((await banc.modifier(id, { societes })).status).toBe(400);
      expect((await banc.fiche(id)).societes).toEqual(['VX']);
    },
  );

  it('R2 - on ajoute puis on retire une société', async () => {
    const { id } = await banc.compte({ societes: ['EB'] });
    const ajout = await banc.modifier(id, { societes: ['EB', 'VX'] });
    expect(ajout.status).toBe(200);
    expect(ajout.body.societes.toSorted()).toEqual(['EB', 'VX']);
    const retrait = await banc.modifier(id, { societes: ['VX'] });
    expect(retrait.status).toBe(200);
    expect(retrait.body.societes).toEqual(['VX']);
  });
});

describe('Contraintes en base', () => {
  // La ligne est recopiée telle quelle : le test ignore le nom des colonnes.
  const refus = async (sql: string, ...valeurs: string[]) => {
    const erreur: unknown = await banc.base
      .$executeRawUnsafe(sql, ...valeurs)
      .then(
        () => undefined,
        (e: unknown) => e,
      );
    expect(erreur, 'la base aurait dû refuser').toBeInstanceOf(Error);
    return inspect(erreur, { depth: null });
  };

  it('§14 - la base refuse le même e-mail en majuscules', async () => {
    const { id } = await banc.compte();
    // 23505 : doublon ; 23514 : base qui n'accepte que des minuscules.
    expect(
      await refus(
        `INSERT INTO utilisateur
         SELECT (jsonb_populate_record(NULL::utilisateur, to_jsonb(u)
           || jsonb_build_object('id', gen_random_uuid(), 'email', upper(u.email)))).*
         FROM utilisateur u WHERE u.id::text = $1`,
        id,
      ),
    ).toMatch(/23505|23514/);
  });

  it('R2 - la base refuse deux fois la même appartenance', async () => {
    const { id } = await banc.compte();
    expect(
      await refus(
        `INSERT INTO appartenance
         SELECT (jsonb_populate_record(NULL::appartenance, to_jsonb(a)
           || jsonb_build_object('id', gen_random_uuid()))).*
         FROM appartenance a WHERE to_jsonb(a)::text LIKE '%' || $1 || '%'
         LIMIT 1`,
        id,
      ),
    ).toMatch(/23505/);
  });
});

describe('R13 - toujours un administrateur actif', () => {
  const adminsActifs = async () =>
    ((await (await banc.admin()).lire('/utilisateurs')).body as any[]).filter(
      (u) => u.actif && u.administrateur,
    );

  beforeAll(async () => {
    const restants = await adminsActifs();
    if (restants.some((u) => !estDeTest(u.email as string))) {
      throw new Error(
        'La base de test contient un administrateur étranger aux tests : le retirer.',
      );
    }
    for (const { id } of restants) {
      if (id !== banc.racine.id) await banc.modifier(id, { actif: false });
    }
  });

  it.each([
    ['désactivé', { actif: false }],
    ['rétrogradé', { administrateur: false }],
  ])('R13 - le dernier ne peut pas être %s', async (_cas, champs) => {
    const { id } = banc.racine;
    // Un administrateur désactivé ne compte pas.
    const ancien = await banc.compte({ administrateur: true });
    expect((await banc.modifier(ancien.id, { actif: false })).status).toBe(200);

    expect((await banc.modifier(id, champs)).status).toBe(409);
    expect(await banc.fiche(id)).toMatchObject({
      actif: true,
      administrateur: true,
    });
  });

  it('R13 - le dernier peut encore changer de nom', async () => {
    const reponse = await banc.modifier(banc.racine.id, { nom: 'Racine Bis' });
    expect(reponse.status).toBe(200);
  });

  it.each([
    ['deux désactivations', { actif: false }, { actif: false }],
    [
      'deux rétrogradations',
      { administrateur: false },
      { administrateur: false },
    ],
    [
      'une désactivation et une rétrogradation',
      { actif: false },
      { administrateur: false },
    ],
  ])('R13 - %s simultanées : il en reste un', async (_cas, surA, surB) => {
    const a: Personne = banc.racine;
    const b = await banc.compte({ administrateur: true });
    await banc.connecter(b); // configure son code
    const versionA = (await banc.fiche(a.id)).version;
    const versionB = (await banc.fiche(b.id)).version;
    const admin = await banc.admin();

    const [resA, resB] = await Promise.all([
      admin.appeler('patch', `/utilisateurs/${a.id}`, {
        version: versionA,
        ...surA,
      }),
      admin.appeler('patch', `/utilisateurs/${b.id}`, {
        version: versionB,
        ...surB,
      }),
    ]);

    // Le second peut aussi être refusé parce que sa session vient d'être fermée.
    const statuts = [resA.status, resB.status].toSorted((a, b) => a - b);
    expect(statuts[0]).toBe(200);
    expect([401, 403, 409]).toContain(statuts[1]);

    banc.remplacerRacine(resA.status === 200 ? b : a);
    expect((await adminsActifs()).map((u) => u.id)).toEqual([banc.racine.id]);
  });
});
