import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const requete = vi.fn<typeof fetch>()

const json = (corps: object, status: number) =>
  Promise.resolve(
    new Response(JSON.stringify(corps), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
const enMarche = () => json({ statut: 'ok', base: 'ok' }, 200)
const enPanne = () => json({ statut: 'indisponible', base: 'indisponible' }, 503)
const horsReseau = () => Promise.reject(new TypeError('ECONNREFUSED fictif'))

/** Import tardif : le client peut lire fetch et VITE_API_URL dès l'import. */
async function afficher(adresseApi?: string) {
  vi.stubEnv('VITE_API_URL', adresseApi)
  vi.resetModules()
  const { default: App } = await import('./App.tsx')
  render(<App />)
}

const urlAppelee = () => {
  const cible = requete.mock.calls[0][0]
  return cible instanceof Request ? cible.url : String(cible)
}

beforeEach(() => {
  requete.mockReset()
  vi.stubGlobal('fetch', requete)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('Écran - affiche le chargement tant que l’API n’a pas répondu', async () => {
  requete.mockReturnValue(new Promise(() => {}))
  await afficher()
  expect(await screen.findByText(/chargement/i)).toBeTruthy()
  expect(screen.queryByText(/système opérationnel/i)).toBeNull()
  expect(screen.queryByText(/service indisponible/i)).toBeNull()
})

it('Écran - affiche « Système opérationnel » quand /health répond 200', async () => {
  requete.mockImplementation(enMarche)
  await afficher()
  expect(await screen.findByText(/système opérationnel/i)).toBeTruthy()
  expect(screen.queryByText(/chargement/i)).toBeNull()
  expect(screen.queryByText(/service indisponible/i)).toBeNull()
})

it.each([
  ['quand /health répond 503', enPanne],
  ['quand l’API est injoignable', horsReseau],
])('Écran - affiche « Service indisponible » %s, sans détail', async (_cas, reponse) => {
  requete.mockImplementation(reponse)
  await afficher()
  expect(await screen.findByText(/service indisponible/i)).toBeTruthy()
  expect(screen.getByRole('button', { name: /réessayer/i })).toBeTruthy()
  expect(screen.queryByText(/système opérationnel/i)).toBeNull()
  expect(document.body.textContent).not.toContain('ECONNREFUSED')
})

it('Écran - « Réessayer » rappelle l’API et affiche le nouvel état', async () => {
  requete.mockImplementation(enPanne)
  await afficher()
  const bouton = await screen.findByRole('button', { name: /réessayer/i })

  requete.mockImplementation(enMarche)
  fireEvent.click(bouton)

  expect(await screen.findByText(/système opérationnel/i)).toBeTruthy()
  expect(screen.queryByText(/service indisponible/i)).toBeNull()
})

it.each([
  ['par défaut', undefined, 'http://localhost:3100/health'],
  ['réglée', 'http://api.exemple.test', 'http://api.exemple.test/health'],
])('Écran - appelle l’API à l’adresse VITE_API_URL (%s)', async (_cas, adresse, attendue) => {
  requete.mockImplementation(enMarche)
  await afficher(adresse)
  await screen.findByText(/système opérationnel/i)
  expect(urlAppelee()).toBe(attendue)
})
