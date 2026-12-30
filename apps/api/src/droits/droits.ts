import { CodeSociete, type Role } from '../generated/prisma/enums.js';

export const DROITS = [
  'liberer-lot',
  'prix-client',
  'prix-intersocietes',
  'prix-producteur',
  'vue-consolidee',
] as const;
export type Droit = (typeof DROITS)[number];

export interface RoleDansSociete {
  societe: CodeSociete;
  role: Role;
}

/** R3 : la direction n'a que ces droits. N'y ajouter que de la lecture. */
export const DROITS_DE_LECTURE: readonly Droit[] = [
  'prix-client',
  'prix-intersocietes',
  'prix-producteur',
  'vue-consolidee',
];

/** R2, R6, R12 : les rôles de chaque société et leurs droits. */
const ROLES: Record<CodeSociete, Partial<Record<Role, readonly Droit[]>>> = {
  EB: {
    achats: ['prix-producteur'],
    station: [],
    qualite: ['liberer-lot'],
    logistique: ['prix-intersocietes'],
    finance: ['prix-intersocietes', 'prix-producteur'],
    direction: DROITS_DE_LECTURE,
  },
  VX: {
    commercial: ['prix-client', 'prix-intersocietes'],
    logistique: [],
    finance: ['prix-client', 'prix-intersocietes'],
    direction: DROITS_DE_LECTURE,
  },
};

export const roleExiste = (societe: CodeSociete, role: Role): boolean =>
  ROLES[societe][role] !== undefined;

/** R3 : la direction ne vaut que donnée dans toutes les sociétés. */
export const directionComplete = (roles: readonly RoleDansSociete[]): boolean =>
  Object.values(CodeSociete).every((societe) =>
    roles.some((r) => r.societe === societe && r.role === 'direction'),
  );

/** R12 : la direction ne contourne pas la qualité. */
export const cumulInterdit = (roles: readonly RoleDansSociete[]): boolean =>
  roles.some(({ role }) => role === 'direction') &&
  roles.some(({ role }) => role === 'qualite');

/** Les droits dans cette société, triés (R1, R5). */
export function droitsDe(
  roles: readonly RoleDansSociete[],
  societe: CodeSociete,
): Droit[] {
  const cumul = cumulInterdit(roles); // possible seulement si écrit en base
  const droits = roles
    .filter((r) => r.societe === societe)
    .filter((r) => r.role !== 'qualite' || !cumul)
    .filter((r) => r.role !== 'direction' || directionComplete(roles))
    .flatMap(({ role }) => ROLES[societe][role] ?? []);
  return [...new Set(droits)].toSorted();
}

/** R11 : ces rôles exigent toujours le code du téléphone. */
export const rendSensible = (roles: readonly RoleDansSociete[]): boolean =>
  roles.some(({ role }) => role === 'direction' || role === 'finance');

/** Les rôles d'un compte, à partir de ses appartenances lues en base. */
export const rolesDe = (
  appartenances: { societe: { code: CodeSociete }; roles: { role: Role }[] }[],
): RoleDansSociete[] =>
  appartenances.flatMap(({ societe, roles }) =>
    roles.map(({ role }) => ({ societe: societe.code, role })),
  );
