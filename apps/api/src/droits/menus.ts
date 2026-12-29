import type { CodeSociete, Role } from '../generated/prisma/enums.js';
import { directionComplete, type RoleDansSociete } from './droits.js';

/** Dans l'ordre d'affichage. */
export const MENUS = [
  'dossiers',
  'clients',
  'commandes',
  'achats',
  'stocks',
  'qualite',
  'export',
  'import',
  'transport',
  'finance',
  'pilotage',
] as const;
export type Menu = (typeof MENUS)[number];

/** Qui voit quel menu. La direction voit tout ; tout autre rôle voit « dossiers ». */
const ROLES_DU_MENU: Record<
  Exclude<Menu, 'dossiers'>,
  Partial<Record<CodeSociete, readonly Role[]>>
> = {
  clients: { VX: ['commercial', 'finance'] },
  commandes: { EB: ['achats'], VX: ['commercial', 'logistique', 'finance'] },
  achats: { EB: ['achats', 'finance'] },
  stocks: { EB: ['station', 'qualite', 'logistique'] },
  qualite: { EB: ['qualite', 'station'] },
  export: { EB: ['logistique'] },
  import: { VX: ['logistique'] },
  transport: { EB: ['logistique'], VX: ['logistique', 'commercial'] },
  finance: { EB: ['finance'], VX: ['finance'] },
  pilotage: {},
};

/** R1. Sert à l'affichage seulement : chaque route garde son propre contrôle (R2). */
export function menusDe(
  roles: readonly RoleDansSociete[],
  societe: CodeSociete,
): Menu[] {
  if (directionComplete(roles)) return [...MENUS];
  const siens = roles
    .filter((r) => r.societe === societe && r.role !== 'direction')
    .map(({ role }) => role);
  return MENUS.filter((menu) =>
    menu === 'dossiers'
      ? siens.length > 0
      : ROLES_DU_MENU[menu][societe]?.some((role) => siens.includes(role)),
  );
}
