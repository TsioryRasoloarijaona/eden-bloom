import { z } from 'zod';
import { texteSchema } from '../connexion/connexion.schemas.js';

/** Sans les accents : le service les retire, et chercher un texte vide rendrait tout. */
export const rechercheSchema = texteSchema
  .trim()
  .min(2)
  .max(100)
  .refine(
    (texte) =>
      texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').length >= 2,
    'texte trop court',
  );

/** Chaque module ajoute sa sorte, avec son droit et son périmètre (R8). */
export const resultatsReponse = z.array(
  z.object({
    sorte: z.enum(['utilisateur']),
    id: z.uuid(),
    titre: z.string(),
    detail: z.string(),
  }),
);
export type Resultats = z.infer<typeof resultatsReponse>;
