import { isIP } from 'node:net';
import { z } from 'zod';

const ORIGINE_LOCALE = 'http://localhost:5180';
const ADRESSE_ATTENDUE = 'attendu : postgresql://…@hôte:port/base';
const PORT_ATTENDU = 'attendu : un port entre 1 et 65535';
const PROXY_ATTENDU =
  'attendu : une adresse ou une plage, comme 172.17.0.1 ou 172.17.0.0/16';
const CLE_ATTENDUE = 'attendu : 32 octets en base64';

function estOrigineWeb(valeur: string): boolean {
  return (
    /^https?:/.test(valeur) &&
    URL.canParse(valeur) &&
    new URL(valeur).origin === valeur
  );
}

function estAdressePostgres(valeur: string): boolean {
  if (!/^postgres(ql)?:/.test(valeur) || !URL.canParse(valeur)) return false;
  const { hostname, pathname } = new URL(valeur);
  return hostname !== '' && pathname.length > 1;
}

/** Buffer.from ignore ce qui n'est pas du base64 : on compare l'aller-retour. */
function estCleDe32Octets(valeur: string): boolean {
  const octets = Buffer.from(valeur, 'base64');
  return octets.length === 32 && octets.toString('base64') === valeur;
}

/** Une seule adresse ou plage. /0 croirait tout le monde. */
function estAdresseOuPlage(valeur: string): boolean {
  const [adresse, taille, ...reste] = valeur.split('/');
  const version = isIP(adresse);
  if (version === 0 || reste.length > 0) return false;
  if (taille === undefined) return true;
  const bits = /^\d{1,3}$/.test(taille) ? Number(taille) : 0;
  return bits >= 1 && bits <= (version === 4 ? 32 : 128);
}

const schema = z
  .object({
    APP_ENV: z.enum(
      ['developpement', 'test', 'recette', 'production'],
      'attendu : developpement, test, recette ou production',
    ),
    DATABASE_URL: z
      .string(ADRESSE_ATTENDUE)
      .refine(estAdressePostgres, ADRESSE_ATTENDUE),
    PORT: z.coerce
      .number(PORT_ATTENDU)
      .int(PORT_ATTENDU)
      .min(1, PORT_ATTENDU)
      .max(65535, PORT_ATTENDU),
    WEB_ORIGIN: z
      .string()
      .refine(
        estOrigineWeb,
        'attendu : une origine comme https://erp.exemple.com, sans / final',
      )
      .optional(),
    CLE_CHIFFREMENT: z
      .string(CLE_ATTENDUE)
      .refine(estCleDe32Octets, CLE_ATTENDUE),
    PROXY_DE_CONFIANCE: z
      .string()
      .refine(estAdresseOuPlage, PROXY_ATTENDU)
      .optional(),
  })
  .transform((env, ctx) => {
    const local = env.APP_ENV === 'developpement' || env.APP_ENV === 'test';
    const webOrigin = env.WEB_ORIGIN ?? (local ? ORIGINE_LOCALE : undefined);
    if (!webOrigin) {
      ctx.addIssue({
        code: 'custom',
        path: ['WEB_ORIGIN'],
        message: 'obligatoire en recette et en production',
      });
      return z.NEVER;
    }
    return {
      appEnv: env.APP_ENV,
      databaseUrl: env.DATABASE_URL,
      port: env.PORT,
      webOrigin,
      cleChiffrement: Buffer.from(env.CLE_CHIFFREMENT, 'base64'),
      proxyDeConfiance: env.PROXY_DE_CONFIANCE,
    };
  });

export type Config = z.infer<typeof schema>;

export function lireConfig(env: Record<string, string | undefined>): Config {
  const lecture = schema.safeParse(env);
  if (lecture.success) return lecture.data;
  // Nos propres messages, sans l'erreur Zod en cause : aucune valeur affichée.
  const details = lecture.error.issues.map(
    ({ path, message }) => `- ${path.join('.')} : ${message}`,
  );
  throw new Error(`Configuration invalide\n${details.join('\n')}`);
}
