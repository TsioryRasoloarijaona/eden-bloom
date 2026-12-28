import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App.tsx'

const requete = vi.hoisted(() => {
  const fn = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fn)
  return fn
})

afterEach(cleanup)

/** Comme un vrai fetch sans réponse : seule l'annulation y met fin. */
const sansReponse: typeof fetch = (cible) =>
  new Promise((_, refuser) => {
    const { signal } = cible as Request
    signal.addEventListener('abort', () => refuser(signal.reason))
  })

it('Écran - sans réponse de l’API, « Service indisponible » après plus de 10 s', async () => {
  requete.mockImplementation(sansReponse)
  const debut = performance.now()
  render(<App />)
  expect(await screen.findByText(/service indisponible/i, {}, { timeout: 20_000 })).toBeTruthy()
  expect(performance.now() - debut).toBeGreaterThan(10_000)
  expect(screen.getByRole('button', { name: /réessayer/i })).toBeTruthy()
}, 25_000)

it('Écran - « Réessayer » ne perd pas le focus', async () => {
  requete.mockResolvedValueOnce(Response.json({}, { status: 503 }))
  render(<App />)
  const bouton = await screen.findByRole('button', { name: /réessayer/i })
  bouton.focus()
  requete.mockResolvedValueOnce(Response.json({ statut: 'ok', base: 'ok' }))
  fireEvent.click(bouton)
  expect(document.activeElement).not.toBe(document.body)
  await screen.findByText(/système opérationnel/i)
  expect(document.activeElement).not.toBe(document.body)
})
