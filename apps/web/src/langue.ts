import { useSyncExternalStore } from 'react'
import { appeler, client, type Moi } from './api.ts'
import { es } from './textes/es.ts'
import { fr, type Textes } from './textes/fr.ts'

export type Langue = NonNullable<Moi['langue']>

const TEXTES: Record<Langue, Textes> = { fr, es }
const estLangue = (valeur: string | null | undefined): valeur is Langue => valeur === 'fr' || valeur === 'es'

let connecte = false
let duCompte: Moi['langue'] = null
/** Choix en route vers le serveur : affiché sans attendre. */
let enRoute: Langue | undefined
let affichee: Langue

const abonnes = new Set<() => void>()

function choisie(): Langue {
  const appareil = localStorage.getItem('langue')
  return (
    enRoute ??
    duCompte ??
    (estLangue(appareil) ? appareil : navigator.languages.map((l) => l.slice(0, 2)).find(estLangue)) ??
    'fr'
  )
}

function actualiser() {
  affichee = choisie()
  document.documentElement.lang = affichee
  abonnes.forEach((prevenir) => prevenir())
}
actualiser()

/** À chaque lecture de /moi ; null quand on revient à la connexion. */
export function suivreCompte(moi: Moi | null) {
  // L'API refuse d'enregistrer une langue tant que le code n'est pas configuré.
  connecte = moi?.etape === 'connecte'
  duCompte = moi?.langue ?? null
  actualiser()
}

let file: Promise<unknown> = Promise.resolve()

/** Rend le statut du serveur ; autre que 204, l'ancienne langue est revenue. */
export async function choisirLangue(langue: Langue): Promise<number> {
  if (!connecte) {
    localStorage.setItem('langue', langue)
    duCompte = null
    actualiser()
    return 204
  }
  enRoute = langue
  actualiser()
  // L'un après l'autre : le serveur garde bien le dernier choix.
  const envoi = file.then(() => appeler(client.PUT('/moi/langue', { body: { langue } })))
  file = envoi
  const { statut } = await envoi
  if (statut === 204) {
    duCompte = langue
    // Pour la page de connexion, où le compte n'est pas encore connu.
    localStorage.setItem('langue', langue)
  }
  if (file !== envoi) return statut === 401 ? statut : 204
  enRoute = undefined
  actualiser()
  return statut
}

const abonner = (prevenir: () => void) => {
  abonnes.add(prevenir)
  return () => void abonnes.delete(prevenir)
}

export const useLangue = () => useSyncExternalStore(abonner, () => affichee)
export const useTextes = () => TEXTES[useLangue()]
