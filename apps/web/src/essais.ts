import { configure, fireEvent, screen, waitFor } from '@testing-library/react'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { expect, vi } from 'vitest'

// Outils communs aux tests d'écrans : faux serveur et vraie page (main.tsx).

// Le premier import de la page (routeur, QR) peut être lent.
vi.setConfig({ testTimeout: 20_000 })
configure({ asyncUtilTimeout: 3_000 })

export const API = 'http://localhost:3100'
export const ID = '11111111-1111-4111-8111-111111111111'
export const LIEN = 'http://localhost:5180/activation#jeton=jeton-fictif-du-lien'

export type Appel = { route: string; corps: unknown; url: string; cookies: RequestCredentials }
type Reponse = [status: number, corps?: unknown]
/** Une règle peut attendre (réponse lente) ou lever une erreur (API injoignable). */
type Regle = Reponse | ((corps: any, url: URL) => Reponse | Promise<Reponse>)
export type Regles = Record<string, Regle>

export const moi = (champs: object = {}) => ({
  id: ID,
  email: 'amina@erp-essai.test',
  nom: 'Amina Fictive',
  administrateur: false,
  sensible: false,
  etape: 'connecte',
  societes: [{ code: 'EB', nom: 'Eden Bloom' }],
  societeActive: 'EB',
  droits: [],
  langue: null,
  menus: [],
  ...champs,
})

export const DEUX_SOCIETES = [
  { code: 'EB', nom: 'Eden Bloom' },
  { code: 'VX', nom: 'Veggie X' },
]

export const compte = (champs: object = {}) => ({
  id: ID,
  email: 'karim@erp-essai.test',
  nom: 'Karim Fictif',
  actif: true,
  administrateur: false,
  sensible: false,
  codeConfigure: false,
  societes: ['EB'],
  roles: [],
  version: 3,
  ...champs,
})

export const REFUS: Reponse = [401, { statusCode: 401, message: 'Refus fictif' }]

/** Répond selon « MÉTHODE /chemin » ; sans règle : 401, comme une API sans session. */
export function fauxServeur(regles: Regles) {
  const appels: Appel[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (cible, options) => {
      const requete = cible instanceof Request ? cible : new Request(cible, options)
      const texte = await requete.clone().text()
      const corps: unknown = texte ? JSON.parse(texte) : undefined
      const url = new URL(requete.url)
      const route = `${requete.method} ${url.pathname}`
      appels.push({ route, corps, url: requete.url, cookies: requete.credentials })
      const regle = regles[route] ?? (route === 'GET /health' ? [200, { statut: 'ok', base: 'ok' }] : REFUS)
      const [status, reponse] = typeof regle === 'function' ? await regle(corps, url) : regle
      return reponse === undefined
        ? new Response(null, { status })
        : Response.json(reponse, { status })
    }),
  )
  return {
    regles,
    appels,
    corpsDe: (route: string) => appels.filter((a) => a.route === route).map((a) => a.corps),
  }
}

const racines = vi.hoisted(() => [] as Root[])

vi.mock('react-dom/client', async (importer) => {
  const reel = await importer<typeof import('react-dom/client')>()
  const createRoot: typeof reel.createRoot = (...args) => {
    const racine = reel.createRoot(...args)
    racines.push(racine)
    return racine
  }
  return { ...reel, createRoot, default: { ...reel, createRoot } }
})

// Un routeur quitté écoute encore « Précédent » : il répondrait à la place de la page du test suivant.
const ecouteurs: Parameters<typeof window.addEventListener>[] = []
const ecouter = window.addEventListener.bind(window)
window.addEventListener = (...args: Parameters<typeof window.addEventListener>) => {
  if (args[0] === 'popstate') ecouteurs.push(args)
  ecouter(...args)
}

/** Ouvre la vraie page à cette adresse, comme un navigateur. */
export async function ouvrir(chemin: string) {
  window.history.replaceState(null, '', chemin)
  document.body.innerHTML = '<div id="root"></div>'
  document.documentElement.lang = 'fr' // comme index.html
  vi.resetModules()
  await import('./main.tsx')
}

export async function fermerPage() {
  await act(async () => racines.splice(0).forEach((racine) => racine.unmount()))
  ecouteurs.splice(0).forEach((args) => window.removeEventListener(...args))
  document.body.innerHTML = ''
  localStorage.clear()
  sessionStorage.clear()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
}

/** Champ de saisie par son libellé ; ignore un bouton « Afficher le mot de passe ». */
export async function champs(libelle: RegExp): Promise<HTMLInputElement[]> {
  const trouves = await screen.findAllByLabelText(libelle)
  return trouves.filter((e): e is HTMLInputElement => e instanceof HTMLInputElement)
}

/** Remplit tous les champs de ce libellé (mot de passe et sa confirmation). */
export async function remplir(libelle: RegExp, valeur: string) {
  const cibles = await champs(libelle)
  expect(cibles.length).toBeGreaterThan(0)
  for (const champ of cibles) fireEvent.change(champ, { target: { value: valeur } })
}

export const bouton = (nom: RegExp) => screen.findByRole('button', { name: nom })

export async function cliquer(nom: RegExp) {
  fireEvent.click(await bouton(nom))
}

/** Lien ou bouton : le choix appartient à l'écran. */
export const actions = (nom: RegExp) => [
  ...screen.queryAllByRole('link', { name: nom }),
  ...screen.queryAllByRole('button', { name: nom }),
]

export async function suivre(nom: RegExp) {
  await waitFor(() => expect(actions(nom)[0]).toBeTruthy())
  fireEvent.click(actions(nom)[0])
}

/** Clique, puis accepte la demande de confirmation s'il y en a une. */
export async function cliquerEtConfirmer(nom: RegExp, fini: () => boolean) {
  vi.stubGlobal('confirm', () => true)
  await cliquer(nom)
  await waitFor(() => {
    const confirmer = screen.queryByRole('button', { name: /^(confirmer|oui)/i })
    if (!fini() && confirmer) fireEvent.click(confirmer)
    expect(fini()).toBe(true)
  })
}

export const alerte = async () => (await screen.findByRole('alert')).textContent ?? ''

export const page = () => window.location.pathname

export const attendrePage = (chemin: string) =>
  waitFor(() => expect(page()).toBe(chemin), { timeout: 3_000 })

/** Langues réglées dans le navigateur, la préférée d'abord. */
export function navigateur(...langues: string[]) {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(langues[0])
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(langues)
}

/** Bouton, lien, case ou liste : la forme du choix de langue appartient à l'écran. */
export async function choisirLangue(nom: 'Français' | 'Español') {
  const trouver = () =>
    (['button', 'link', 'radio', 'menuitemradio', 'option'] as const).flatMap((role) =>
      screen.queryAllByRole(role, { name: new RegExp(nom, 'i') }),
    )[0]
  await waitFor(() => expect(trouver(), `choix « ${nom} »`).toBeTruthy())
  const choix = trouver()
  if (choix instanceof HTMLOptionElement) {
    fireEvent.change(choix.closest('select')!, { target: { value: choix.value } })
  } else {
    fireEvent.click(choix)
  }
}

export const langueAffichee = () => document.documentElement.lang

/** Retient une réponse jusqu'à liberer(). */
export function retenue() {
  let liberer = () => {}
  const attente = new Promise<void>((finir) => (liberer = finir))
  return { attente, liberer: () => liberer() }
}

/** La page est affichée et ne bouge plus. */
export async function attendreStable() {
  await waitFor(() => expect(document.querySelector('h1')).toBeTruthy(), { timeout: 5_000 })
  let avant = ''
  for (let calme = 0; calme < 3; ) {
    await act(() => new Promise((finir) => setTimeout(finir, 30)))
    const texte = document.body.innerHTML
    calme = texte === avant ? calme + 1 : 0
    avant = texte
  }
}
