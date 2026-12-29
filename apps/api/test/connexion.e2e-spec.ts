import {
  avancer,
  Banc,
  cookiesPoses,
  emailFictif,
  HEURE,
  ID_INCONNU,
  JOUR,
  jetonDuLien,
  lignesDeLaBase,
  MINUTE,
  MOT_DE_PASSE,
  type Navigateur,
  type Personne,
} from './comptes.js';
import { creerApp } from './outils.js';

const AUTRE_MOT_DE_PASSE = 'Autre-mot-de-passe-2';
const MAUVAIS = 'Mauvais-mot-de-passe-9';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

const essayer = (nav: Navigateur, email: string, motDePasse: string) =>
  nav.poster('/connexion', { email, motDePasse });

const activer = (jeton: string, motDePasse = MOT_DE_PASSE) =>
  banc.navigateur().poster('/activation', { jeton, motDePasse });

const statut = async (p: Personne, motDePasse: string) =>
  (await essayer(banc.navigateur(), p.email, motDePasse)).status;

describe('R5 - lien d’activation', () => {
  it('R5 - le compte est créé sans mot de passe, avec un lien valable 24 h', async () => {
    const { personne, corps } = await banc.inviter();
    expect(corps.lienActivation).toMatch(
      /^http:\/\/localhost:5180\/activation#jeton=[^&\s]{20,}$/,
    );
    const duree = new Date(corps.expireLe as string).getTime() - Date.now();
    expect(Math.abs(duree - JOUR)).toBeLessThan(1_000);
    expect(await statut(personne, MOT_DE_PASSE)).toBe(401);
  });

  it('R5 - activer répond 204 sans connecter, puis la connexion marche', async () => {
    const { personne, jeton } = await banc.inviter();
    const nav = banc.navigateur();
    const reponse = await nav.poster('/activation', {
      jeton,
      motDePasse: MOT_DE_PASSE,
    });
    expect(reponse.status).toBe(204);
    expect(cookiesPoses(reponse)).toEqual([]);
    expect((await nav.lire('/moi')).status).toBe(401);
    await banc.identifier(personne, 'connecte', nav);
    expect((await nav.lire('/moi')).body).toMatchObject({
      id: personne.id,
      email: personne.email,
      etape: 'connecte',
    });
  });

  it('R5 - un lien déjà utilisé est refusé, le mot de passe ne change pas', async () => {
    const { personne, jeton } = await banc.inviter();
    expect((await activer(jeton)).status).toBe(204);
    expect((await activer(jeton, AUTRE_MOT_DE_PASSE)).status).toBe(400);
    expect(await statut(personne, AUTRE_MOT_DE_PASSE)).toBe(401);
    expect(await statut(personne, MOT_DE_PASSE)).toBe(200);
  });

  it('R5 - valable à 23 h 59, expiré à 24 h 01', async () => {
    const valable = await banc.inviter();
    avancer(23 * HEURE + 59 * MINUTE);
    expect((await activer(valable.jeton)).status).toBe(204);

    const expire = await banc.inviter();
    avancer(24 * HEURE + MINUTE);
    expect((await activer(expire.jeton)).status).toBe(400);
    expect(await statut(expire.personne, MOT_DE_PASSE)).toBe(401);
  });

  it('R5 - un nouveau lien annule le précédent', async () => {
    const { personne, jeton } = await banc.inviter();
    const nouveau = await banc.nouveauLien(personne.id);
    expect(nouveau).not.toBe(jeton);
    expect((await activer(jeton)).status).toBe(400);
    expect((await activer(nouveau)).status).toBe(204);
  });

  it('R5 - mot de passe oublié : le lien remplace l’ancien mot de passe', async () => {
    const personne = await banc.compte();
    const jeton = await banc.nouveauLien(personne.id);
    expect((await activer(jeton, AUTRE_MOT_DE_PASSE)).status).toBe(204);
    expect(await statut(personne, MOT_DE_PASSE)).toBe(401);
    expect(await statut(personne, AUTRE_MOT_DE_PASSE)).toBe(200);
  });

  it('R5 - deux activations simultanées du même lien : une seule passe', async () => {
    const { personne, jeton } = await banc.inviter();
    const mots = Array.from(
      { length: 4 },
      (_, i) => `Mot-simultane-${i}-fictif`,
    );
    const statuts = (
      await Promise.all(mots.map((mot) => activer(jeton, mot)))
    ).map((r) => r.status);
    expect(statuts.toSorted((a, b) => a - b)).toEqual([204, 400, 400, 400]);
    for (const [i, mot] of mots.entries()) {
      expect(await statut(personne, mot)).toBe(statuts[i] === 204 ? 200 : 401);
    }
  });

  it.each([
    ['inconnu', 'jeton-fictif-inconnu-jeton-fictif-inconnu'],
    ['vide', ''],
    ['absent', undefined],
    ['d’un autre type', { fictif: true }],
  ])('R5 - refuse un jeton %s', async (_cas, jeton) => {
    const reponse = await banc
      .navigateur()
      .poster('/activation', { jeton, motDePasse: MOT_DE_PASSE });
    expect(reponse.status).toBe(400);
  });

  it('R5 - un lien demandé pour un compte inconnu : 404', async () => {
    const admin = await banc.admin();
    expect(
      (await admin.poster(`/utilisateurs/${ID_INCONNU}/lien`)).status,
    ).toBe(404);
  });
});

describe('R6 - mot de passe', () => {
  it('R6 - 11 caractères refusés sans user le lien, 12 acceptés', async () => {
    const { personne, jeton } = await banc.inviter();
    expect((await activer(jeton, 'Onze-carac1')).status).toBe(400);
    expect((await activer(jeton, 'Douze-carac1')).status).toBe(204);
    expect(await statut(personne, 'Douze-carac1')).toBe(200);
  });

  it('R5, R6 - ni mot de passe ni jeton lisibles dans la base', async () => {
    const active = await banc.compte();
    const { jeton } = await banc.inviter();
    const lignes = await lignesDeLaBase(banc.base);
    const contenu = lignes.map((l) => l.texte).join('\n');
    expect(contenu).toContain(active.email); // la lecture couvre bien la base
    expect(contenu).not.toContain(MOT_DE_PASSE);
    expect(contenu).not.toContain(jeton);
    expect(contenu).not.toContain(Buffer.from(jeton).toString('hex'));
  });

  // Le seul test au coût réel : ailleurs, le hachage est allégé.
  it('R6 - la vraie application garde un hachage coûteux', async () => {
    const { personne, jeton } = await banc.inviter();
    const reelle = await creerApp();
    try {
      const { default: request } = await import('supertest');
      const serveur = reelle.getHttpServer();
      await request(serveur)
        .post('/activation')
        .send({ jeton, motDePasse: MOT_DE_PASSE })
        .expect(204);
      await request(serveur)
        .post('/connexion')
        .send({ email: personne.email, motDePasse: MOT_DE_PASSE })
        .expect(200);
    } finally {
      await reelle.close();
    }
    const lignes = await lignesDeLaBase(banc.base);
    const cout = lignes
      .filter((l) => l.texte.includes(personne.id))
      .map((l) => /\$scrypt\$ln=(\d+)/.exec(l.texte)?.[1])
      .find(Boolean);
    expect(Number(cout)).toBeGreaterThanOrEqual(17);
  });
});

describe('R9 - refus de connexion', () => {
  it('R9 - même réponse : e-mail inconnu, mauvais mot de passe, compte désactivé ou jamais activé', async () => {
    const actif = await banc.compte();
    const desactive = await banc.compte();
    expect((await banc.modifier(desactive.id, { actif: false })).status).toBe(
      200,
    );
    const { personne: jamaisActive } = await banc.inviter();

    const reponses = [
      await essayer(banc.navigateur(), emailFictif('inconnu'), MOT_DE_PASSE),
      await essayer(banc.navigateur(), actif.email, MAUVAIS),
      await essayer(banc.navigateur(), desactive.email, MOT_DE_PASSE),
      await essayer(banc.navigateur(), jamaisActive.email, MOT_DE_PASSE),
    ];
    for (const reponse of reponses) {
      expect(reponse.status).toBe(401);
      expect(reponse.body).toEqual(reponses[0].body);
      expect(cookiesPoses(reponse)).toEqual([]);
    }
  });

  it('R9 - l’e-mail se saisit sans tenir compte des majuscules', async () => {
    const personne = await banc.compte();
    const reponse = await essayer(
      banc.navigateur(),
      personne.email.toUpperCase(),
      MOT_DE_PASSE,
    );
    expect(reponse.status).toBe(200);
  });

  it('R9 - après 5 échecs, 429 même avec le bon mot de passe ; possible 15 min plus tard', async () => {
    const personne = await banc.compte();
    const nav = banc.navigateur();
    for (let i = 0; i < 5; i++) {
      expect((await essayer(nav, personne.email, MAUVAIS)).status).toBe(401);
    }
    expect((await essayer(nav, personne.email, MOT_DE_PASSE)).status).toBe(429);
    avancer(15 * MINUTE + 1_000);
    expect((await essayer(nav, personne.email, MOT_DE_PASSE)).status).toBe(200);
  });

  it('R9 - 4 échecs, puis 1 autre 16 min après : pas d’attente', async () => {
    const personne = await banc.compte();
    const nav = banc.navigateur();
    for (let i = 0; i < 4; i++) await essayer(nav, personne.email, MAUVAIS);
    avancer(16 * MINUTE);
    expect((await essayer(nav, personne.email, MAUVAIS)).status).toBe(401);
    expect((await essayer(nav, personne.email, MOT_DE_PASSE)).status).toBe(200);
  });

  it('R9 - changer les majuscules de l’e-mail ne contourne pas l’attente', async () => {
    const { email } = await banc.compte();
    const nav = banc.navigateur();
    for (const essai of [
      email,
      email.toUpperCase(),
      email,
      email.toUpperCase(),
      email,
    ]) {
      expect((await essayer(nav, essai, MAUVAIS)).status).toBe(401);
    }
    expect((await essayer(nav, email.toUpperCase(), MAUVAIS)).status).toBe(429);
  });

  it('R9 - un e-mail inconnu est bloqué pareil : rien ne révèle les comptes', async () => {
    const inconnu = emailFictif('inconnu');
    const nav = banc.navigateur();
    for (let i = 0; i < 5; i++) {
      expect((await essayer(nav, inconnu, MAUVAIS)).status).toBe(401);
    }
    expect((await essayer(nav, inconnu, MAUVAIS)).status).toBe(429);
  });

  it('R9 - une rafale simultanée ne donne pas plus de 5 essais', async () => {
    const { email } = await banc.compte();
    const nav = banc.navigateur();
    const statuts = (
      await Promise.all(
        Array.from({ length: 12 }, () => essayer(nav, email, MAUVAIS)),
      )
    ).map((r) => r.status);
    expect(new Set(statuts)).toEqual(new Set([401, 429]));
    expect(statuts.filter((s) => s === 401).length).toBeLessThanOrEqual(5);
  });

  it('R9 - les connexions réussies ne comptent pas comme des échecs', async () => {
    const personne = await banc.compte();
    const nav = banc.navigateur();
    for (let i = 0; i < 7; i++) {
      expect((await essayer(nav, personne.email, MOT_DE_PASSE)).status).toBe(
        200,
      );
    }
  });

  it.each([
    ['vide', {}],
    ['sans mot de passe', { email: 'agent@erp-essai.test' }],
    ['d’un autre type', { email: { fictif: 1 }, motDePasse: ['x'] }],
  ])('R9 - une saisie %s est refusée par 400', async (_cas, corps) => {
    expect((await banc.navigateur().poster('/connexion', corps)).status).toBe(
      400,
    );
  });
});

describe('SEC-01 - cookie et origine', () => {
  it('le cookie de session est inaccessible au JavaScript', async () => {
    const { email } = await banc.compte();
    const cookies = cookiesPoses(
      await essayer(banc.navigateur(), email, MOT_DE_PASSE),
    );
    expect(cookies.length).toBeGreaterThan(0);
    for (const cookie of cookies) {
      expect(cookie).toMatch(/;\s*httponly/i);
      expect(cookie).toMatch(/;\s*secure/i);
      expect(cookie).toMatch(/;\s*samesite=(lax|strict)/i);
    }
  });

  it('une écriture venue d’un autre site est refusée, celle du web acceptée', async () => {
    const { email } = await banc.compte({ societes: ['EB', 'VX'] });
    const corps = { email, motDePasse: MOT_DE_PASSE };
    const depuis = (nav: Navigateur, origine: string) => ({
      connexion: () =>
        nav.appeler('post', '/connexion', corps, { Origin: origine }),
      societe: () =>
        nav.appeler('put', '/moi/societe', { code: 'VX' }, { Origin: origine }),
    });
    const nav = banc.navigateur();
    const piege = depuis(nav, 'https://pirate.exemple.test');
    const web = depuis(nav, 'http://localhost:5180');

    expect((await piege.connexion()).status).toBe(403);
    const connexion = await web.connexion();
    expect(connexion.status).toBe(200);
    // Sans cet en-tête, le navigateur refuse le cookie.
    expect(connexion.headers['access-control-allow-credentials']).toBe('true');
    expect([401, 403]).toContain((await piege.societe()).status);
    expect((await nav.lire('/moi')).body.societeActive).toBeNull();
    expect((await web.societe()).status).toBe(200);
  });

  it('le lien contient un jeton différent à chaque compte', async () => {
    const a = await banc.inviter();
    const b = await banc.inviter();
    expect(jetonDuLien(a.corps.lienActivation)).not.toBe(b.jeton);
  });
});
