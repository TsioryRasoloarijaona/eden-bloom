import { z } from 'zod';
import { DROITS } from '../droits/droits.js';
import { MENUS } from '../droits/menus.js';
import { CodeSociete, Langue } from '../generated/prisma/enums.js';
import { etapeSchema } from './etape.js';

export const codeSocieteSchema = z.enum(CodeSociete);

/**
 * Texte saisi, sans caractère de contrôle ni moitié de caractère : PostgreSQL
 * refuse certains d'entre eux, et aucun n'a de sens ici.
 */
export const texteSchema = z
  .string()
  .refine((texte) => !/[\p{Cc}\p{Cs}]/u.test(texte), 'caractère non permis');

/** Toujours en minuscules : la base refuse le reste. */
export const emailSchema = z.email().max(254).toLowerCase();

export const connexionSchema = z.object({
  email: emailSchema,
  motDePasse: texteSchema.min(1),
});
export type Connexion = z.infer<typeof connexionSchema>;

export const etapeReponse = z.object({ etape: etapeSchema });

export const codeSchema = z.object({ code: texteSchema.trim().min(1).max(20) });
export type Code = z.infer<typeof codeSchema>;

export const activationSchema = z.object({
  jeton: texteSchema.min(1).max(200),
  motDePasse: texteSchema.min(12).max(200),
});
export type Activation = z.infer<typeof activationSchema>;

export const choixSocieteSchema = z.object({ code: codeSocieteSchema });
export type ChoixSociete = z.infer<typeof choixSocieteSchema>;

export const choixLangueSchema = z.object({ langue: z.enum(Langue) });
export type ChoixLangue = z.infer<typeof choixLangueSchema>;

export const moiReponse = z.object({
  id: z.uuid(),
  email: z.string(),
  nom: z.string(),
  administrateur: z.boolean(),
  sensible: z.boolean(),
  etape: etapeSchema,
  /** Vide : jamais choisie. */
  langue: z.enum(Langue).nullable(),
  societes: z.array(z.object({ code: codeSocieteSchema, nom: z.string() })),
  societeActive: codeSocieteSchema.nullable(),
  /** Dans la société active. */
  droits: z.array(z.enum(DROITS)),
  /** Dans la société active, dans l'ordre d'affichage. */
  menus: z.array(z.enum(MENUS)),
});
export type Moi = z.infer<typeof moiReponse>;

export const preparationReponse = z.object({
  secret: z.string(),
  uri: z.string(),
});
export const codesSecoursReponse = z.object({
  codesSecours: z.array(z.string()),
});
