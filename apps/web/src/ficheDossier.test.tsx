import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import type { Moi } from './api.ts'
import { fauxServeur, fermerPage, moi } from './essais.ts'
import { FicheDossier } from './FicheDossier.tsx'

// EBXV-18, R9 : fiche dossier à sept onglets. Un onglet interdit est absent, contenu compris.

afterEach(async () => {
  cleanup()
  await fermerPage()
})

const NOMS = {
  resume: 'Résumé',
  lignes: 'Lignes produit',
  chronologie: 'Chronologie',
  pieces: 'Pièces',
  anomalies: 'Anomalies',
  marge: 'Coûts et marge',
  reglements: 'Règlements',
}
type Onglet = keyof typeof NOMS
const TOUS = Object.keys(NOMS) as Onglet[]
const COMMUNS: Onglet[] = ['resume', 'lignes', 'chronologie', 'pieces', 'anomalies']
const contenu = (onglet: Onglet) => `contenu-fictif-${onglet}`

function afficher(champs: object, adresse = '/dossier-essai') {
  fauxServeur({})
  window.history.replaceState(null, '', adresse)
  const onglets = Object.fromEntries(TOUS.map((o) => [o, <p key={o}>{contenu(o)}</p>])) as Record<Onglet, ReactNode>
  const personne = moi({ langue: 'fr', menus: ['dossiers'], ...champs }) as unknown as Moi
  const router = createBrowserRouter([
    { path: '*', element: <FicheDossier moi={personne} titre="DOS-FICTIF-1" onglets={onglets} /> },
  ])
  render(<RouterProvider router={router} />)
}

/** Onglet, lien ou bouton : la forme appartient à l'écran. */
const onglet = (o: Onglet) =>
  (['tab', 'link', 'button'] as const).flatMap((role) => screen.queryAllByRole(role, { name: NOMS[o] }))[0]
const presents = () => TOUS.filter((o) => onglet(o))
const visible = (o: Onglet) => {
  const element = screen.queryByText(contenu(o))
  return element !== null && !element.closest('[hidden]')
}
const visibles = () => TOUS.filter(visible)
const estChoisi = (o: Onglet) =>
  onglet(o).getAttribute('aria-selected') === 'true' ||
  ['page', 'true'].includes(onglet(o).getAttribute('aria-current') ?? '')
const ongletDansAdresse = () => new URLSearchParams(window.location.search).get('onglet')

// Droits et menus tels que l'API les donne (tableaux de L1-03 et de L1-09).
const DIRECTION = {
  droits: ['prix-client', 'prix-intersocietes', 'prix-producteur', 'vue-consolidee'],
  menus: ['dossiers', 'finance', 'pilotage'],
}
const PERSONNES: [string, object, Onglet[]][] = [
  ['achats EB', { societeActive: 'EB', droits: ['prix-producteur'] }, []],
  ['logistique EB', { societeActive: 'EB', droits: ['prix-intersocietes'] }, []],
  ['station EB', { societeActive: 'EB', droits: [] }, []],
  [
    'finance EB',
    { societeActive: 'EB', droits: ['prix-intersocietes', 'prix-producteur'], menus: ['dossiers', 'finance'] },
    ['marge', 'reglements'],
  ],
  ['achats et logistique EB', { societeActive: 'EB', droits: ['prix-intersocietes', 'prix-producteur'] }, ['marge']],
  ['droits de Veggie X, dans Eden Bloom', { societeActive: 'EB', droits: ['prix-client', 'prix-intersocietes'] }, []],
  ['commercial VX', { societeActive: 'VX', droits: ['prix-client', 'prix-intersocietes'] }, ['marge']],
  ['logistique VX', { societeActive: 'VX', droits: [] }, []],
  [
    'finance VX',
    { societeActive: 'VX', droits: ['prix-client', 'prix-intersocietes'], menus: ['dossiers', 'finance'] },
    ['marge', 'reglements'],
  ],
  ['droits d’Eden Bloom, dans Veggie X', { societeActive: 'VX', droits: ['prix-intersocietes', 'prix-producteur'] }, []],
  ['direction dans EB', { societeActive: 'EB', ...DIRECTION }, ['marge', 'reglements']],
  ['direction dans VX', { societeActive: 'VX', ...DIRECTION }, ['marge', 'reglements']],
]

describe('R9 - onglets permis', () => {
  it.each(PERSONNES)('R9 - %s', async (_cas, champs, reserves) => {
    afficher(champs)
    await screen.findByRole('heading', { level: 1, name: 'DOS-FICTIF-1' })
    const permis = [...COMMUNS, ...reserves]
    expect(presents()).toEqual(permis)
    for (const interdit of TOUS.filter((o) => !permis.includes(o))) {
      expect(document.documentElement.innerHTML).not.toContain(contenu(interdit))
      expect(document.body.textContent).not.toContain(NOMS[interdit])
    }
  })

  it('R9 - dans l’ordre du cahier', async () => {
    afficher({ ...DIRECTION })
    await screen.findByText(contenu('resume'))
    for (const [i, o] of TOUS.slice(1).entries()) {
      const suit = onglet(TOUS[i]).compareDocumentPosition(onglet(o))
      expect(suit & Node.DOCUMENT_POSITION_FOLLOWING, NOMS[o]).toBeTruthy()
    }
  })

  it('R9 - sans le menu Dossiers, aucun contenu', async () => {
    afficher({ menus: [] })
    await waitFor(() => expect(document.body.textContent).not.toBe(''))
    expect(document.documentElement.innerHTML).not.toContain('contenu-fictif')
  })
})

describe('R9 - onglet dans l’adresse', () => {
  it('sans rien dans l’adresse : Résumé', async () => {
    afficher({})
    await waitFor(() => expect(visibles()).toEqual(['resume']))
    expect(estChoisi('resume')).toBe(true)
  })

  it.each(TOUS)('?onglet=%s ouvre cet onglet', async (o) => {
    afficher(DIRECTION, `/dossier-essai?onglet=${o}`)
    await waitFor(() => expect(visibles()).toEqual([o]))
    expect(TOUS.filter(estChoisi)).toEqual([o])
  })

  it.each([
    ['inconnu', 'nimporte'],
    ['vide', ''],
    ['nom hérité d’un objet', 'constructor'],
    ['interdit : marge', 'marge'],
    ['interdit : règlements', 'reglements'],
  ])('R9 - %s : Résumé, sans contenu réservé', async (_cas, valeur) => {
    afficher({ droits: ['prix-producteur'] }, `/dossier-essai?onglet=${valeur}`)
    await waitFor(() => expect(visibles()).toEqual(['resume']))
    expect(estChoisi('resume')).toBe(true)
    expect(document.documentElement.innerHTML).not.toMatch(/contenu-fictif-(marge|reglements)/)
  })

  it('cliquer sur un onglet l’ouvre et change l’adresse', async () => {
    afficher({})
    await screen.findByText(contenu('resume'))
    fireEvent.click(onglet('pieces'))
    await waitFor(() => expect(visibles()).toEqual(['pieces']))
    expect(ongletDansAdresse()).toBe('pieces')
    expect(window.location.pathname).toBe('/dossier-essai')
  })
})

describe('R10 - au clavier', () => {
  it('R10 - on passe d’un onglet au suivant et on l’ouvre', async () => {
    afficher({})
    await screen.findByText(contenu('resume'))
    if (onglet('resume').getAttribute('role') === 'tab') {
      onglet('resume').focus()
      fireEvent.keyDown(onglet('resume'), { key: 'ArrowRight', code: 'ArrowRight' })
      await waitFor(() => expect(document.activeElement).toBe(onglet('lignes')))
    } else {
      expect(onglet('lignes').matches('a[href], button')).toBe(true)
      expect(onglet('lignes').tabIndex).toBe(0)
      onglet('lignes').focus()
    }
    // Entrée sur un lien ou un bouton : le navigateur clique.
    if (!visible('lignes')) fireEvent.click(document.activeElement!)
    await waitFor(() => expect(visibles()).toEqual(['lignes']))
    expect(document.activeElement).toBe(onglet('lignes'))
  })
})
