import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const IV = 12;
const SCEAU = 16;

/** AES-256-GCM. Le contexte lie le texte chiffré à sa ligne : recopié ailleurs, il ne s'ouvre pas. */
export function chiffrer(cle: Buffer, texte: string, contexte: string): string {
  const iv = randomBytes(IV);
  const chiffre = createCipheriv('aes-256-gcm', cle, iv);
  chiffre.setAAD(Buffer.from(contexte));
  const contenu = Buffer.concat([
    chiffre.update(texte, 'utf8'),
    chiffre.final(),
  ]);
  return Buffer.concat([iv, chiffre.getAuthTag(), contenu]).toString('base64');
}

/** undefined si le texte a été modifié, déplacé, ou chiffré avec une autre clé. */
export function dechiffrer(
  cle: Buffer,
  chiffre: string,
  contexte: string,
): string | undefined {
  const octets = Buffer.from(chiffre, 'base64');
  try {
    const clair = createDecipheriv('aes-256-gcm', cle, octets.subarray(0, IV), {
      authTagLength: SCEAU,
    });
    clair.setAAD(Buffer.from(contexte));
    clair.setAuthTag(octets.subarray(IV, IV + SCEAU));
    return Buffer.concat([
      clair.update(octets.subarray(IV + SCEAU)),
      clair.final(),
    ]).toString('utf8');
  } catch {
    return undefined;
  }
}
