import { creerClient } from '@eden-bloom/client'
import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('R7 - le client généré appelle /health à l’adresse donnée', async () => {
  const requete = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json({ statut: 'ok', base: 'ok' })),
  )
  vi.stubGlobal('fetch', requete)

  const { data } = await creerClient('http://api.exemple.test').GET('/health')

  expect(data).toEqual({ statut: 'ok', base: 'ok' })
  expect((requete.mock.calls[0][0] as Request).url).toBe('http://api.exemple.test/health')
})
