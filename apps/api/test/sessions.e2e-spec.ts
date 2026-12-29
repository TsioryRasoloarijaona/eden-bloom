import {
  avancer,
  Banc,
  HEURE,
  JOUR,
  MINUTE,
  type Navigateur,
} from './comptes.js';

let banc: Banc;
beforeAll(async () => {
  banc = await Banc.ouvrir();
});
afterAll(() => banc?.fermer());

const moi = async (nav: Navigateur) => (await nav.lire('/moi')).status;

describe('R10 - fermeture immédiate des sessions', () => {
  it('R10 - désactiver ferme toutes les sessions ; réactiver ne les rouvre pas', async () => {
    const personne = await banc.compte();
    const ordinateur = await banc.connecter(personne);
    const telephone = await banc.connecter(personne);
    expect([await moi(ordinateur), await moi(telephone)]).toEqual([200, 200]);

    const reponse = await banc.modifier(personne.id, { actif: false });
    expect(reponse.status).toBe(200);
    expect(reponse.body.actif).toBe(false);
    expect([await moi(ordinateur), await moi(telephone)]).toEqual([401, 401]);
    const connexion = await banc.navigateur().poster('/connexion', {
      email: personne.email,
      motDePasse: personne.motDePasse,
    });
    expect(connexion.status).toBe(401);

    expect((await banc.modifier(personne.id, { actif: true })).status).toBe(
      200,
    );
    expect([await moi(ordinateur), await moi(telephone)]).toEqual([401, 401]);
    expect(await moi(await banc.connecter(personne))).toBe(200);
  });

  it('R10 - un compte désactivé entre le mot de passe et le code n’entre pas', async () => {
    const personne = await banc.compte({ sensible: true });
    await banc.connecter(personne);
    const nav = await banc.identifier(personne, 'code');
    await banc.modifier(personne.id, { actif: false });
    const { status } = await nav.poster('/connexion/code', {
      code: personne.codesSecours[0],
    });
    expect(status).toBe(401);
    expect(await moi(nav)).toBe(401);
  });

  it('R10 - changer le mot de passe ferme toutes les sessions', async () => {
    const personne = await banc.compte();
    const sessions = [
      await banc.connecter(personne),
      await banc.connecter(personne),
    ];
    const temoin = await banc.connecter(await banc.compte());

    personne.motDePasse = 'Nouveau-mot-fictif-2';
    await banc.activer(
      await banc.nouveauLien(personne.id),
      personne.motDePasse,
    );
    for (const session of sessions) expect(await moi(session)).toBe(401);
    expect(await moi(temoin)).toBe(200); // seules les siennes
    expect(await moi(await banc.connecter(personne))).toBe(200);
  });

  it('R10 - réinitialiser le code ferme les sessions et annule l’ancien code', async () => {
    const personne = await banc.compte({ sensible: true });
    const session = await banc.connecter(personne);
    const anciensSecours = personne.codesSecours;
    const reponse = await (
      await banc.admin()
    ).poster(`/utilisateurs/${personne.id}/reinitialiser-code`);
    expect(reponse.status).toBe(204);
    expect(await moi(session)).toBe(401);
    expect((await banc.fiche(personne.id)).codeConfigure).toBe(false);

    await banc.connecter(personne); // configure un nouveau code
    const nav = await banc.identifier(personne, 'code');
    const { status } = await nav.poster('/connexion/code', {
      code: anciensSecours[0],
    });
    expect(status).toBe(401);
  });

  it('SEC-01 - se déconnecter ferme la session sur le serveur, pas que le cookie', async () => {
    const personne = await banc.compte();
    const nav = await banc.connecter(personne);
    const autre = await banc.connecter(personne);
    const copie = nav.copier();
    expect((await nav.poster('/deconnexion')).status).toBe(204);
    expect(await moi(nav)).toBe(401);
    expect(await moi(copie)).toBe(401);
    expect(await moi(autre)).toBe(200);
  });

  it('SEC-01 - valider le code change la session : l’ancien cookie ne vaut rien', async () => {
    const personne = await banc.compte({ sensible: true });
    await banc.connecter(personne);
    const nav = await banc.identifier(personne, 'code');
    const copie = nav.copier();
    await nav.poster('/connexion/code', { code: personne.codesSecours[0] });
    expect(await moi(nav)).toBe(200);
    expect((await copie.lire('/moi')).body.etape).not.toBe('connecte');
  });
});

describe('R11 - durée d’une session', () => {
  it('R11 - 8 h sans activité ferment la session, l’activité la prolonge', async () => {
    const nav = await banc.connecter(await banc.compte());
    for (let i = 0; i < 2; i++) {
      avancer(7 * HEURE + 58 * MINUTE);
      expect(await moi(nav)).toBe(200);
    }
    avancer(8 * HEURE + MINUTE);
    expect(await moi(nav)).toBe(401);
  });

  it('R11 - même active, une session se ferme après 7 jours', async () => {
    const nav = await banc.connecter(await banc.compte());
    const debut = Date.now();
    while (Date.now() + 7 * HEURE < debut + 7 * JOUR) {
      avancer(7 * HEURE);
      expect(await moi(nav)).toBe(200);
    }
    avancer(debut + 7 * JOUR - MINUTE - Date.now());
    expect(await moi(nav)).toBe(200);
    avancer(2 * MINUTE);
    expect(await moi(nav)).toBe(401);
  });
});
