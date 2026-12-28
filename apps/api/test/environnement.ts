import { config } from 'dotenv';
import { urlBaseDeTest } from './base-de-test.js';

const HOTES_LOCAUX = ['localhost', '127.0.0.1', '[::1]'];

/**
 * Environnement des tests. En local, .env vise erp_dev : on vise erp_test sur
 * le même serveur. Une base distante n'est jamais remplacée : urlBaseDeTest la
 * refuse si son nom ne finit pas par _test.
 */
export function environnementDeTest() {
  config({ quiet: true });
  return {
    APP_ENV: 'test',
    DATABASE_URL: urlBaseDeTest(viserErpTest(process.env.DATABASE_URL ?? '')),
    PORT: '3100',
  };
}

function viserErpTest(adresse: string): string {
  // URL.canParse : l'erreur de new URL() contient l'adresse, donc le mot de passe.
  if (!URL.canParse(adresse)) return adresse;
  const url = new URL(adresse);
  if (url.pathname.endsWith('_test') || !HOTES_LOCAUX.includes(url.hostname)) {
    return adresse;
  }
  url.pathname = '/erp_test';
  return url.href;
}
