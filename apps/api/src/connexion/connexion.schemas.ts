import { z } from 'zod';
import { CodeSociete } from '../generated/prisma/enums.js';
import { etapeSchema } from './etape.js';

export const codeSocieteSchema = z.enum(CodeSociete);

/** Toujours en minuscules : la base refuse le reste. */
export const emailSchema = z.email().max(254).toLowerCase();

export const connexionSchema = z.object({
  email: emailSchema,
  motDePasse: z.string().min(1),
});
export type Connexion = z.infer<typeof connexionSchema>;

export const etapeReponse = z.object({ etape: etapeSchema });

export const codeSchema = z.object({ code: z.string().trim().min(1).max(20) });
export type Code = z.infer<typeof codeSchema>;

export const activationSchema = z.object({
  jeton: z.string().min(1).max(200),
  motDePasse: z.string().min(12).max(200),
});
export type Activation = z.infer<typeof activationSchema>;

export const choixSocieteSchema = z.object({ code: codeSocieteSchema });
export type ChoixSociete = z.infer<typeof choixSocieteSchema>;

export const moiReponse = z.object({
  id: z.uuid(),
  email: z.string(),
  nom: z.string(),
  administrateur: z.boolean(),
  sensible: z.boolean(),
  etape: etapeSchema,
  societes: z.array(z.object({ code: codeSocieteSchema, nom: z.string() })),
  societeActive: codeSocieteSchema.nullable(),
});
export type Moi = z.infer<typeof moiReponse>;

export const preparationReponse = z.object({
  secret: z.string(),
  uri: z.string(),
});
export const codesSecoursReponse = z.object({
  codesSecours: z.array(z.string()),
});
