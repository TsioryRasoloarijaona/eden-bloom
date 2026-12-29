import { types } from 'node:util';
import { Prisma } from '../generated/prisma/client.js';
import type { Droit } from './droits.js';

/** Pour chaque champ confidentiel, tous les droits exigés pour le voir. */
export type ReglesPrix = Readonly<Record<string, readonly Droit[]>>;

/**
 * À vérifier avant de trier, filtrer ou exporter sur ce champ (R7). Tout ce qui
 * n'est pas un nom simple (« lignes.prixClient », « -prixClient ») est refusé.
 * Un nom simple mais inconnu est permis : le module doit limiter ses champs
 * triables par une liste fermée.
 */
export function champPermis(
  champ: string,
  regles: ReglesPrix,
  droits: readonly Droit[],
): boolean {
  return (
    /^[A-Za-z_]\w*$/.test(champ) && droitsSuffisants(champ, regles, droits)
  );
}

/**
 * R7 : une copie sans les champs interdits, à toute profondeur. Le type rendu
 * ne le dit pas : un champ de regles peut manquer. Un objet qu'on ne sait pas
 * filtrer (instance de classe, Map, toJSON) lève une erreur.
 */
export function sansPrixInterdits<T>(
  valeur: T,
  regles: ReglesPrix,
  droits: readonly Droit[],
): T {
  const filtrer = (v: unknown): unknown => {
    if (v === null || (typeof v !== 'object' && typeof v !== 'function')) {
      return v;
    }
    if (Array.isArray(v)) return Array.from(v, filtrer);
    if (estObjetSimple(v)) {
      return Object.fromEntries(
        Object.entries(v)
          .filter(([champ]) => droitsSuffisants(champ, regles, droits))
          .map(([champ, contenu]) => [champ, filtrer(contenu)]),
      );
    }
    // Pas instanceof Decimal : la classe peut venir d'un autre chargement.
    if (types.isDate(v) || Prisma.Decimal.isDecimal(v)) return v;
    // Sans la valeur : elle contient peut-être un prix.
    throw new TypeError(
      'Filtre des prix : objet non pris en charge. Le convertir en objet simple.',
    );
  };
  return filtrer(valeur) as T;
}

/** hasOwn : le nom peut être celui d'une propriété héritée (« constructor »). */
const droitsSuffisants = (
  champ: string,
  regles: ReglesPrix,
  droits: readonly Droit[],
): boolean =>
  !Object.hasOwn(regles, champ) ||
  regles[champ].every((droit) => droits.includes(droit));

function estObjetSimple(valeur: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(valeur);
  return (
    (prototype === Object.prototype || prototype === null) &&
    !('toJSON' in valeur && typeof valeur.toJSON === 'function')
  );
}
