import { fireEvent, screen, waitFor } from '@testing-library/react'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { expect, vi } from 'vitest'

// Outils communs aux tests d'écrans : faux serveur et vraie page (main.tsx).

// Le premier import de la page (routeur, QR) peut être lent.
vi.setConfig({ testTimeout: 20_000 })

export const API = 'http://localhost:3100'
export const ID = '11111111-1111-4111-8111-111111111111'
export const LIEN = 'http://localhost:5180/activation#jeton=jeton-fictif-du-lien'

export type Appel = { route: string; corps: unknown; url: string; cookies: RequestCredentials }
type Reponse = [status: number, corps?: unknown]
type Regle = Reponse | ((corps: any) => Reponse)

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
export function fauxServeur(regles: Record<string, Regle>) {
  const appels: Appel[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (cible, options) => {
      const requete = cible instanceof Request ? cible : new Request(cible, options)
      const texte = await requete.clone().text()
      const corps: unknown = texte ? JSON.parse(texte) : undefined
      const { pathname } = new URL(requete.url)
      const route = `${requete.method} ${pathname}`
      appels.push({ route, corps, url: requete.url, cookies: requete.credentials })
      const regle = regles[route] ?? (route === 'GET /health' ? [200, { statut: 'ok', base: 'ok' }] : REFUS)
      const [status, reponse] = typeof regle === 'function' ? regle(corps) : regle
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

/** Ouvre la vraie page à cette adresse, comme un navigateur. */
export async function ouvrir(chemin: string) {
  window.history.replaceState(null, '', chemin)
  document.body.innerHTML = '<div id="root"></div>'
  vi.resetModules()
  await import('./main.tsx')
}

export async function fermerPage() {
  await act(async () => racines.splice(0).forEach((racine) => racine.unmount()))
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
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
