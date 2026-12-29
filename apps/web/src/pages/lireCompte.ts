import type { CodeSociete } from '../api.ts'

/** Ce que le formulaire ChampsCompte contient. */
export function lireCompte(formulaire: HTMLFormElement) {
  const saisie = new FormData(formulaire)
  const administrateur = saisie.has('administrateur')
  return {
    email: String(saisie.get('email')).trim(),
    nom: String(saisie.get('nom')).trim(),
    societes: saisie.getAll('societes') as CodeSociete[],
    administrateur,
    sensible: administrateur || saisie.has('sensible'),
  }
}
