// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import { build } from 'vite'

afterEach(() => vi.unstubAllEnvs())

it('EBXV-18 - la version construite ne contient pas la page d’exemple /modele-dossier', async () => {
  vi.stubEnv('NODE_ENV', 'production')
  const resultat = await build({ mode: 'production', logLevel: 'silent', build: { write: false } })
  const fichiers = [resultat].flat().flatMap((r) => ('output' in r ? r.output : []))
  const code = fichiers.map((f) => (f.type === 'chunk' ? f.code : '')).join('\n')
  // Témoin : c'est bien l'application qui a été construite.
  expect(code.includes('/utilisateurs')).toBe(true)
  expect(code.includes('modele-dossier')).toBe(false)
}, 60_000)
