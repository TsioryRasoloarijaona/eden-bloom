import { z } from 'zod';

const ORIGINE_LOCALE = 'http://localhost:5180';
const PORT_ATTENDU = 'attendu : un port entre 1 et 65535';

function estOrigineWeb(valeur: string): boolean {
  return (
    /^https?:/.test(valeur) &&
    URL.canParse(valeur) &&
    new URL(valeur).origin === valeur
  );
}

const schema = z
  .object({
    APP_ENV: z.enum(
      ['developpement', 'test', 'recette', 'production'],
      'attendu : developpement, test, recette ou production',
    ),
    DATABASE_URL: z.url({
      protocol: /^postgres(ql)?$/,
      error: 'attendu : une adresse postgresql://',
    }),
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
