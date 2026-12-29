import {
  avancer,
  Banc,
  codeSuivant,
  lignesDeLaBase,
  mauvaisCode,
  MINUTE,
  type Navigateur,
} from './comptes.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

const saisir = (nav: Navigateur, code: string) =>
  nav.poster('/connexion/code', { code });

/** Compte sensible dont le code est déjà configuré. */
async function compteAvecCode() {
  const personne = await banc.compte({ sensible: true });
  await banc.connecter(personne);
  return personne;
}

describe('R7 - code exigé des comptes sensibles', () => {
  it('R7 - un compte ordinaire se connecte sans code', async () => {
    await banc.identifier(await banc.compte(), 'connecte');
  });

  it.each([
    ['sensible', { sensible: true }],
    ['administrateur', { administrateur: true }],
  ])(
    'R7 - un compte %s sans code n’accède à rien d’autre',
    async (_cas, champs) => {
      const personne = await banc.compte({ ...champs, societes: ['EB', 'VX'] });
      const nav = await banc.identifier(personne, 'configurer-code');
      const moi = await nav.lire('/moi');
      expect(moi.status).toBe(200);
      expect(moi.body).toMatchObject({
        etape: 'configurer-code',
        sensible: true,
      });

      const refus = [
        await nav.appeler('put', '/moi/societe', { code: 'EB' }),
        await nav.lire('/societes'),
        await nav.lire('/utilisateurs'),
        await nav.lire(`/utilisateurs/${personne.id}`),
        await nav.poster('/utilisateurs', {}),
        await nav.poster(`/utilisateurs/${personne.id}/lien`),
        await nav.poster(`/utilisateurs/${personne.id}/reinitialiser-code`),
      ];
      expect(refus.map((r) => r.status)).toEqual(refus.map(() => 403));
      expect((await nav.poster('/deconnexion')).status).toBe(204);
    },
  );

  it('R7 - une fois le code confirmé, la session est ouverte', async () => {
    const personne = await banc.compte({ administrateur: true });
    const nav = await banc.identifier(personne, 'configurer-code');
    const { preparation } = await banc.configurerCode(personne, nav);

    const { secret, uri } = preparation.body;
    expect(secret).toMatch(/^[A-Z2-7]{32,}$/);
    expect(uri).toMatch(/^otpauth:\/\/totp\//);
    expect(new URL(uri as string).searchParams.get('secret')).toBe(secret);

    expect((await nav.lire('/moi')).body.etape).toBe('connecte');
    expect((await nav.lire('/utilisateurs')).status).toBe(200);
  });

  it('R7 - un mauvais code ne configure rien', async () => {
    const personne = await banc.compte({ sensible: true });
    const nav = await banc.identifier(personne, 'configurer-code');
    personne.secret = (await nav.poster('/moi/code/preparer')).body.secret;
    const refus = await nav.poster('/moi/code/confirmer', {
      code: mauvaisCode(personne),
    });
    expect(refus.status).toBe(400);
    expect((await nav.lire('/moi')).body.etape).toBe('configurer-code');
    expect((await banc.fiche(personne.id)).codeConfigure).toBe(false);
  });

  it('R7 - code configuré : le mot de passe seul n’ouvre rien', async () => {
    const personne = await banc.compte({ administrateur: true });
    await banc.connecter(personne);
    const nav = await banc.identifier(personne, 'code');
    for (const reponse of [
      await nav.lire('/utilisateurs'),
      await nav.lire('/societes'),
      await nav.appeler('put', '/moi/societe', { code: 'EB' }),
      // Sinon un voleur de mot de passe remplacerait le téléphone.
      await nav.poster('/moi/code/preparer'),
      await nav.poster('/moi/code/confirmer', { code: '123456' }),
    ]) {
      expect([401, 403]).toContain(reponse.status);
    }
    expect((await saisir(nav, mauvaisCode(personne))).status).toBe(401);
    expect([401, 403]).toContain((await nav.lire('/utilisateurs')).status);

    const bon = await saisir(nav, codeSuivant(personne));
    expect(bon.status).toBe(200);
    expect(bon.body).toEqual({ etape: 'connecte' });
    expect((await nav.lire('/utilisateurs')).status).toBe(200);
  });

  it('R7 - un code sans mot de passe donné avant : 401', async () => {
    const personne = await compteAvecCode();
    const reponse = await saisir(banc.navigateur(), codeSuivant(personne));
    expect(reponse.status).toBe(401);
  });

  it('R7 - le code d’une autre personne est refusé', async () => {
    const personne = await compteAvecCode();
    const autre = await compteAvecCode();
    const nav = await banc.identifier(personne, 'code');
    expect((await saisir(nav, codeSuivant(autre))).status).toBe(401);
  });

  it('R7 - un code déjà configuré ne se remplace pas', async () => {
    const nav = await banc.connecter(await banc.compte({ sensible: true }));
    expect((await nav.poster('/moi/code/preparer')).status).toBe(409);
  });

  it.each([
    ['création', false],
    ['modification', true],
  ])(
    'R7 - un administrateur reste sensible (%s)',
    async (_cas, enModifiant) => {
      let id: string;
      if (enModifiant) {
        ({ id } = await banc.compte({ administrateur: true }));
        const { status } = await banc.modifier(id, { sensible: false });
        expect([200, 400, 409]).toContain(status);
      } else {
        const { personne } = await banc.inviter({
          administrateur: true,
          sensible: false,
        });
        id = personne.id;
      }
      expect(await banc.fiche(id)).toMatchObject({
        administrateur: true,
        sensible: true,
      });
    },
  );

  it.each([
    ['sensible', { sensible: true }],
    ['administrateur', { administrateur: true }],
  ])(
    'R7 - devenir %s en pleine session exige aussitôt le code',
    async (_cas, champs) => {
      const personne = await banc.compte({ societes: ['EB', 'VX'] });
      const nav = await banc.identifier(personne, 'connecte');
      expect((await banc.modifier(personne.id, champs)).status).toBe(200);
      for (const reponse of [
        await nav.appeler('put', '/moi/societe', { code: 'EB' }),
        await nav.lire('/utilisateurs'),
      ]) {
        expect([401, 403]).toContain(reponse.status);
      }
      await banc.identifier(personne, 'configurer-code');
    },
  );
});

describe('R8 - codes à usage unique', () => {
  it('R8 - un code déjà servi est refusé, le suivant passe', async () => {
    const personne = await compteAvecCode();
    const code = codeSuivant(personne);
    const premier = await banc.identifier(personne, 'code');
    expect((await saisir(premier, code)).status).toBe(200);

    const second = await banc.identifier(personne, 'code');
    expect((await saisir(second, code)).status).toBe(401);
    expect((await saisir(second, codeSuivant(personne))).status).toBe(200);
  });

  it('R8 - le code qui a servi à configurer ne sert pas à se connecter', async () => {
    const personne = await banc.compte({ sensible: true });
    const nav = await banc.identifier(personne, 'configurer-code');
    personne.secret = (await nav.poster('/moi/code/preparer')).body.secret;
    const code = codeSuivant(personne);
    expect((await nav.poster('/moi/code/confirmer', { code })).status).toBe(
      200,
    );
    const autre = await banc.identifier(personne, 'code');
    expect((await saisir(autre, code)).status).toBe(401);
  });

  it.each(['téléphone', 'secours'])(
    'R8 - le même code (%s) envoyé deux fois en même temps : un seul passe',
    async (genre) => {
      const personne = await compteAvecCode();
      const navs = [
        await banc.identifier(personne, 'code'),
        await banc.identifier(personne, 'code'),
      ];
      const code =
        genre === 'secours' ? personne.codesSecours[0] : codeSuivant(personne);
      const statuts = (
        await Promise.all(navs.map((nav) => saisir(nav, code)))
      ).map((r) => r.status);
      expect(statuts.toSorted((a, b) => a - b)).toEqual([200, 401]);
    },
  );

  it('R8 - dix codes de secours différents, chacun utilisable une fois', async () => {
    const personne = await compteAvecCode();
    const [premier, second] = personne.codesSecours;
    expect(new Set(personne.codesSecours).size).toBe(10);

    const nav = await banc.identifier(personne, 'code');
    expect((await saisir(nav, premier)).body).toEqual({ etape: 'connecte' });
    expect((await nav.lire('/moi')).body.etape).toBe('connecte');

    const autre = await banc.identifier(personne, 'code');
    expect((await saisir(autre, premier)).status).toBe(401);
    expect((await saisir(autre, second)).status).toBe(200);
  });

  it('R8 - les codes de secours ne sont montrés qu’une fois', async () => {
    const personne = await banc.compte({ sensible: true });
    const nav = await banc.connecter(personne);
    const suite = [
      await nav.lire('/moi'),
      await nav.poster('/moi/code/preparer'),
      await nav.poster('/moi/code/confirmer', { code: codeSuivant(personne) }),
      await (await banc.admin()).lire(`/utilisateurs/${personne.id}`),
    ];
    expect(suite[2].status).not.toBe(200);
    for (const { text } of suite) {
      expect(text).not.toContain(personne.secret);
      for (const code of personne.codesSecours)
        expect(text).not.toContain(code);
    }
  });

  it('R7, R8 - ni secret ni code de secours lisibles en base', async () => {
    const personne = await compteAvecCode();
    const contenu = (await lignesDeLaBase(banc.base))
      .map((l) => l.texte)
      .join('\n');
    expect(contenu).toContain(personne.email);
    expect(contenu).not.toContain(personne.secret);
    for (const code of personne.codesSecours) {
      expect(contenu).not.toContain(code);
      expect(contenu).not.toContain(code.replaceAll('-', ''));
    }
  });
});

describe('R9 - essais répétés du code', () => {
  it('R9 - après 5 mauvais codes, 429 même avec le bon ; possible 15 min plus tard', async () => {
    const personne = await compteAvecCode();
    const nav = await banc.identifier(personne, 'code');
    for (let i = 0; i < 5; i++) {
      expect((await saisir(nav, mauvaisCode(personne))).status).toBe(401);
    }
    expect((await saisir(nav, codeSuivant(personne))).status).toBe(429);

    avancer(15 * MINUTE + 1_000);
    const apres = await banc.identifier(personne, 'code');
    expect((await saisir(apres, codeSuivant(personne))).status).toBe(200);
  });

  it('R9 - recommencer la connexion ne remet pas le compteur à zéro', async () => {
    const personne = await compteAvecCode();
    for (let i = 0; i < 5; i++) {
      const nav = await banc.identifier(personne, 'code');
      expect((await saisir(nav, mauvaisCode(personne))).status).toBe(401);
    }
    // L'attente peut tomber dès le mot de passe ou au moment du code.
    const nav = banc.navigateur();
    const { status } = await nav.poster('/connexion', {
      email: personne.email,
      motDePasse: personne.motDePasse,
    });
    if (status !== 429) {
      expect((await saisir(nav, codeSuivant(personne))).status).toBe(429);
    }
  });
});
