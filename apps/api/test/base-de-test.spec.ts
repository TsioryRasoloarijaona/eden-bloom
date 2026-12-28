import { inspect } from 'node:util';
import { urlBaseDeTest } from './base-de-test.js';

const SERVEUR =
  'postgresql://agent_fictif:motdepasse-fictif@serveur-fictif:5432';

describe('R3 - les tests refusent une base dont le nom ne finit pas par _test', () => {
  it.each([
    `${SERVEUR}/erp_test`,
    `${SERVEUR}/ci_test`,
    `${SERVEUR}/erp_test?schema=public`,
  ])('R3 - accepte et rend telle quelle une base de test (%#)', (adresse) => {
    expect(urlBaseDeTest(adresse)).toBe(adresse);
  });

  it.each([
    ['développement', `${SERVEUR}/erp_dev`],
    ['production', `${SERVEUR}/erp_production`],
    ['_test au milieu du nom', `${SERVEUR}/erp_test_copie`],
    ['sans le tiret bas', `${SERVEUR}/erptest`],
    ['_test dans un paramètre', `${SERVEUR}/erp_dev?application_name=erp_test`],
    [
      '_test dans le mot de passe',
      'postgresql://agent_fictif:motdepasse-fictif_test@serveur-fictif/erp_dev',
    ],
    ['nom de base absent', SERVEUR],
    ['adresse illisible', 'motdepasse-fictif@@serveur-fictif_test'],
    ['adresse vide', ''],
  ])('R3 - refuse sans afficher l’adresse : %s', (_cas, adresse) => {
    let erreur: unknown;
    try {
      urlBaseDeTest(adresse);
    } catch (e) {
      erreur = e;
    }
    expect(erreur).toBeInstanceOf(Error);
    // inspect montre aussi la cause et les propriétés ajoutées à l'erreur.
    const affiche = inspect(erreur, { depth: null });
    expect(affiche).not.toContain('motdepasse-fictif');
    expect(affiche).not.toContain('agent_fictif');
    expect(affiche).not.toContain('serveur-fictif');
  });
});
