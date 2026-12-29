import { lireConfig } from './config.js';

const lire = (proxy?: string) =>
  lireConfig({
    APP_ENV: 'test',
    DATABASE_URL: 'postgresql://hote-fictif/erp_test',
    PORT: '3100',
    CLE_CHIFFREMENT: Buffer.alloc(32).toString('base64'),
    PROXY_DE_CONFIANCE: proxy,
  }).proxyDeConfiance;

describe('PROXY_DE_CONFIANCE', () => {
  it('absente : aucune confiance', () => {
    expect(lire()).toBeUndefined();
  });

  it.each(['10.0.0.1', '172.17.0.0/16', '::1', 'fd00::/8'])(
    'accepte %s',
    (valeur) => {
      expect(lire(valeur)).toBe(valeur);
    },
  );

  it.each([
    '',
    'true',
    'loopback',
    'caddy.exemple.test',
    '10.0.0.1/33',
    '10.0.0.0/',
    '0.0.0.0/0',
    '::/0',
    '10.0.0.1,10.0.0.2',
  ])('refuse « %s » en la nommant', (valeur) => {
    expect(() => lire(valeur)).toThrow('PROXY_DE_CONFIANCE');
  });
});
