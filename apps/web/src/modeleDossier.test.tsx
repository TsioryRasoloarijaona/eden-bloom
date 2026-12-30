import { screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { attendreStable, fauxServeur, fermerPage, moi, ouvrir } from './essais.ts'

// EBXV-18 : page d'exemple de la fiche dossier, en développement seulement.

afterEach(fermerPage)

const onglets = () =>
  (['tab', 'link', 'button'] as const).flatMap((role) =>
    screen.queryAllByRole(role, { name: /^(Résumé|Lignes produit|Chronologie|Pièces|Anomalies|Coûts et marge|Règlements)$/ }),
  )

const commercial = moi({
  societes: [{ code: 'VX', nom: 'Veggie X' }],
  societeActive: 'VX',
  menus: ['dossiers', 'clients', 'commandes', 'transport'],
  droits: ['prix-client', 'prix-intersocietes'],
})

it('R9 - en développement, /modele-dossier montre la fiche avec les onglets permis', async () => {
  fauxServeur({ 'GET /moi': [200, commercial] })
  await ouvrir('/modele-dossier')
  await attendreStable()
  expect(onglets().map((o) => o.textContent?.trim())).toEqual([
    'Résumé',
    'Lignes produit',
    'Chronologie',
    'Pièces',
    'Anomalies',
    'Coûts et marge',
  ])
})

it('hors développement, /modele-dossier n’existe pas', async () => {
  vi.stubEnv('DEV', false)
  vi.stubEnv('PROD', true)
  vi.stubEnv('MODE', 'production')
  fauxServeur({ 'GET /moi': [200, commercial] })
  await ouvrir('/modele-dossier')
  await attendreStable()
  expect(onglets()).toEqual([])
})
