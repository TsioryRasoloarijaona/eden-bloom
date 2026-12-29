import { createHash, randomBytes } from 'node:crypto';

/** Un jeton de 256 bits : seule son empreinte va en base. */
export const nouveauJeton = () => randomBytes(32).toString('base64url');

export const empreinte = (texte: string) =>
  createHash('sha256').update(texte).digest('base64url');
