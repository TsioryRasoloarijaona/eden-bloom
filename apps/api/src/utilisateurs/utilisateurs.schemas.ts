import { z } from 'zod';
import {
  codeSocieteSchema,
  emailSchema,
  texteSchema,
} from '../connexion/connexion.schemas.js';
import { cumulInterdit, roleExiste } from '../droits/droits.js';
import { CodeSociete, Role } from '../generated/prisma/enums.js';

export const idSchema = z.uuid();

/** R2 : une ou deux sociétés, jamais deux fois la même. */
const societesSchema = z
  .array(codeSocieteSchema)
  .min(1)
  .max(2)
  .refine((codes) => new Set(codes).size === codes.length, 'société en double');

const roleSchema = z.object({
  societe: codeSocieteSchema,
  role: z.enum(Role),
});

/** R2, R3, R12. Le service vérifie en plus que le compte appartient à ces sociétés. */
const rolesSchema = z
  .array(
    roleSchema.refine(
      ({ societe, role }) => roleExiste(societe, role),
      'rôle d’une autre société',
    ),
  )
  .refine(
    (roles) =>
      new Set(roles.map((r) => `${r.societe} ${r.role}`)).size === roles.length,
    'rôle en double',
  )
  .refine((roles) => {
    const { length } = roles.filter(({ role }) => role === 'direction');
    return length === 0 || length === Object.keys(CodeSociete).length;
  }, 'la direction se donne dans les deux sociétés')
  .refine(
    (roles) => !cumulInterdit(roles),
    'direction et qualité ne se cumulent pas',
  );

const champs = z.object({
  email: emailSchema,
  nom: texteSchema.trim().min(1).max(120),
  societes: societesSchema,
  administrateur: z.boolean(),
  sensible: z.boolean(),
  roles: rolesSchema.optional(),
});

export const creationSchema = champs;
export type Creation = z.infer<typeof creationSchema>;

export const modificationSchema = champs
  .extend({ actif: z.boolean() })
  .partial()
  .extend({ version: z.number().int().positive() });
export type Modification = z.infer<typeof modificationSchema>;

export const utilisateurReponse = z.object({
  id: z.uuid(),
  email: z.string(),
  nom: z.string(),
  actif: z.boolean(),
  administrateur: z.boolean(),
  sensible: z.boolean(),
  codeConfigure: z.boolean(),
  societes: z.array(codeSocieteSchema),
  roles: z.array(roleSchema),
  version: z.number().int(),
});
export type FicheUtilisateur = z.infer<typeof utilisateurReponse>;

export const listeReponse = z.array(utilisateurReponse);

export const lienReponse = z.object({
  lienActivation: z.string(),
  expireLe: z.iso.datetime(),
});
export type Lien = z.infer<typeof lienReponse>;

export const creationReponse = lienReponse.extend({
  utilisateur: utilisateurReponse,
});
