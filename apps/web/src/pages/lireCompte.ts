import type { CodeSociete, Role, RoleDansSociete } from '../api.ts'

/** Ces rôles exigent toujours le code du téléphone. */
export const rendSensible = (roles: RoleDansSociete[]) =>
  roles.some(({ role }) => role === 'direction' || role === 'finance')

/** Ce que le formulaire ChampsCompte contient. */
export function lireCompte(formulaire: HTMLFormElement) {
  const saisie = new FormData(formulaire)
  const administrateur = saisie.has('administrateur')
  const societes = saisie.getAll('societes') as CodeSociete[]
  const roles = societes.flatMap((societe) =>
    (saisie.getAll(`roles-${societe}`) as Role[]).map((role) => ({ societe, role })),
  )
  if (saisie.has('direction')) {
    roles.push({ societe: 'EB', role: 'direction' }, { societe: 'VX', role: 'direction' })
  }
  return {
    email: String(saisie.get('email')).trim(),
    nom: String(saisie.get('nom')).trim(),
    societes,
    roles,
    administrateur,
    // Une case bloquée n'est pas dans le formulaire.
    sensible: administrateur || rendSensible(roles) || saisie.has('sensible'),
  }
}
