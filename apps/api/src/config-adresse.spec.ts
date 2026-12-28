import { inspect } from 'node:util';
import { lireConfig } from './config.js';

describe('R1 - DATABASE_URL doit nommer un hôte et une base', () => {
  it.each([
    'postgresql:adresse-fictive',
    'postgresql://',
    'postgresql:///base-fictive',
    'postgres://hote-fictif:5432',
    'postgres://hote-fictif:5432/',
  ])('refuse %s sans afficher sa valeur', (adresse) => {
    let erreur: unknown;
    try {
      lireConfig({ APP_ENV: 'test', PORT: '3100', DATABASE_URL: adresse });
    } catch (e) {
      erreur = e;
    }
    expect(erreur).toBeInstanceOf(Error);
    const affiche = inspect(erreur, { depth: null });
    expect(affiche).toContain('DATABASE_URL');
    expect(affiche).not.toContain('fictif');
    expect(affiche).not.toContain('fictive');
  });
});
