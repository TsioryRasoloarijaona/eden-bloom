import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  attendrePage,
  attendreStable,
  cliquer,
  DEUX_SOCIETES,
  fauxServeur,
  fermerPage,
  moi,
  ouvrir,
  page,
  suivre,
} from './essais.ts'

// EBXV-18 : le menu vient du serveur (`menus`), l'écran n'en déduit rien.

afterEach(fermerPage)

const NOMS = {
  dossiers: 'Dossiers',
  clients: 'Clients',
  commandes: 'Commandes',
  achats: 'Producteurs et achats',
  stocks: 'Station et stocks',
  qualite: 'Qualité',
  export: 'Export',
  import: 'Import',
  transport: 'Transport et livraisons',
  finance: 'Factures et règlements',
  pilotage: 'Pilotage',
}
type Code = keyof typeof NOMS
const CODES = Object.keys(NOMS) as Code[]
const HORS_ACCES = /cette page ne fait pas partie de vos accès/i
const DEMANDER = /demandez vos accès à votre administrateur/i

const chemins = (zone: string) => [
  ...new Set([...document.querySelectorAll(`${zone} a[href^="/"]`)].map((a) => a.getAttribute('href')!)),
]
const texte = () => document.body.textContent ?? ''

async function ouvrirAvec(chemin: string, champs: object) {
  const serveur = fauxServeur({ 'GET /moi': [200, moi(champs)], 'GET /utilisateurs': [200, []] })
  await ouvrir(chemin)
  await attendreStable()
  return serveur
}

describe('R1 - menu', () => {
  it('R1 - chaque code a son nom et son adresse, dans l’ordre reçu', async () => {
    await ouvrirAvec('/', { menus: CODES })
    expect(chemins('nav')).toEqual(['/', ...CODES.map((code) => `/${code}`)])
    for (const code of CODES) {
      const lien = document.querySelector(`nav a[href="/${code}"]`)
      expect(lien?.textContent?.trim()).toBe(NOMS[code])
      expect(lien?.querySelector('svg'), `icône de ${code}`).toBeTruthy()
    }
  })

  it('R1 - rien n’est déduit de la société ni des droits', async () => {
    // Liste impossible en vrai : seul un écran qui recalcule la corrigerait.
    await ouvrirAvec('/', { menus: ['pilotage', 'import'], societeActive: 'EB', droits: ['prix-producteur'] })
    expect(chemins('nav')).toEqual(['/', '/pilotage', '/import'])
  })

  it('R1 - changer de société change le menu', async () => {
    const etat = (societeActive: string, menus: Code[]) =>
      moi({ societes: DEUX_SOCIETES, societeActive, menus })
    const { regles } = fauxServeur({
      'GET /moi': [200, etat('EB', ['dossiers', 'achats'])],
      'PUT /moi/societe': () => {
        const nouvel = etat('VX', ['dossiers', 'clients'])
        regles['GET /moi'] = [200, nouvel]
        return [200, nouvel]
      },
    })
    await ouvrir('/')
    await waitFor(() => expect(chemins('nav')).toEqual(['/', '/dossiers', '/achats']))
    await suivre(/changer/i)
    await attendrePage('/societe')
    await cliquer(/Veggie X/)
    await attendrePage('/')
    await waitFor(() => expect(chemins('nav')).toEqual(['/', '/dossiers', '/clients']))
  })

  it('R1 - la page ouverte est signalée dans le menu', async () => {
    await ouvrirAvec('/finance', { menus: ['dossiers', 'finance'] })
    const ouverts = [...document.querySelectorAll('nav a[aria-current="page"]')]
    expect(ouverts.map((a) => a.getAttribute('href'))).toEqual(['/finance'])
  })
})

describe('R2 - adresse hors menu', () => {
  it.each(CODES)('R2 - /%s tapée à la main, sans ce menu', async (code) => {
    await ouvrirAvec(`/${code}`, { menus: CODES.filter((c) => c !== code) })
    expect(texte()).toMatch(HORS_ACCES)
    expect(texte()).not.toMatch(/en préparation/i)
    expect(page()).toBe(`/${code}`)
    expect(chemins('nav')).toContain('/')
  })

  it('R2, R3 - /utilisateurs sans être administrateur, même avec tous les menus', async () => {
    const { appels } = await ouvrirAvec('/utilisateurs', { menus: CODES })
    expect(texte()).toMatch(HORS_ACCES)
    expect(appels.map((a) => a.route)).not.toContain('GET /utilisateurs')
  })
})

describe('R3 - sans rôle', () => {
  it('R3 - Accueil seul, avec le message', async () => {
    await ouvrirAvec('/', { menus: [] })
    expect(texte()).toMatch(DEMANDER)
    expect(chemins('nav')).toEqual(['/'])
    expect(chemins('main')).toEqual([])
  })

  it('R3 - avec un menu, le message disparaît', async () => {
    await ouvrirAvec('/', { menus: ['dossiers'] })
    expect(chemins('main')).toContain('/dossiers')
    expect(texte()).not.toMatch(DEMANDER)
  })

  it('R3 - l’administrateur sans rôle voit « Utilisateurs », et aucun menu métier', async () => {
    await ouvrirAvec('/', { administrateur: true, menus: [] })
    expect(chemins('nav').toSorted()).toEqual(['/', '/utilisateurs'])
    await fermerPage()
    await ouvrirAvec('/finance', { administrateur: true, menus: [] })
    expect(texte()).toMatch(HORS_ACCES)
  })
})

describe('R4 - module pas encore développé', () => {
  it.each(CODES)('R4 - /%s dit « En préparation », sans chiffre ni bouton', async (code) => {
    await ouvrirAvec(`/${code}`, { menus: [code] })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(NOMS[code])
    expect(document.title).toContain(NOMS[code])
    const contenu = document.querySelector('main')!.cloneNode(true) as HTMLElement
    // La recherche globale est sur toutes les pages : elle ne compte pas.
    contenu.querySelectorAll('search, [role="search"], form').forEach((e) => e.remove())
    expect(contenu.textContent).toMatch(/en préparation/i)
    expect(contenu.textContent).not.toMatch(/\d/)
    expect(contenu.querySelectorAll('button, table')).toHaveLength(0)
  })
})

describe('Accueil', () => {
  it('dit bonjour, puis propose un raccourci par menu, dans l’ordre', async () => {
    await ouvrirAvec('/', { menus: ['dossiers', 'clients', 'finance'] })
    expect(document.querySelector('main')?.textContent).toMatch(/bonjour/i)
    expect(chemins('main')).toEqual(['/dossiers', '/clients', '/finance'])
  })

  it('l’état du système n’est montré qu’à l’administrateur', async () => {
    await ouvrirAvec('/', { administrateur: true, menus: ['dossiers'] })
    expect(await screen.findByText(/système opérationnel/i)).toBeTruthy()
    await fermerPage()
    await ouvrirAvec('/', { menus: CODES, droits: ['vue-consolidee'] })
    expect(texte()).not.toMatch(/état du système|système opérationnel|service indisponible/i)
  })
})
