import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  attendrePage,
  attendreStable,
  champs,
  compte,
  fauxServeur,
  fermerPage,
  ID,
  moi,
  ouvrir,
  page,
  type Regles,
  retenue,
} from './essais.ts'

// EBXV-18, R8 : recherche globale. Le tri de ce qui est permis est fait et testé par l'API.

afterEach(fermerPage)

const FICHE = `/utilisateurs/${ID}`
const ADMIN = { administrateur: true, sensible: true }
const RIEN = /rien trouvé|aucune? [^.]*(résultat|trouvé)|aucun résultat/i
const personne = (titre: string, id = ID) => ({
  sorte: 'utilisateur',
  id,
  titre,
  detail: `${titre.split(' ')[0].toLowerCase()}@erp-essai.test`,
})
const texte = () => document.body.textContent ?? ''
const pause = (ms: number) => act(() => new Promise((finir) => setTimeout(finir, ms)))

let dejaLa = new Set<Element>()
const CLIQUABLES = 'a, button, [role="option"]'

/** Ce que la recherche a fait apparaître : liens, boutons ou options, au choix de l'écran. */
const propositions = () => {
  const nouveaux = [...document.querySelectorAll<HTMLElement>(CLIQUABLES)].filter((e) => !dejaLa.has(e))
  return nouveaux.filter((e) => !nouveaux.some((autre) => autre !== e && e.contains(autre)))
}
const proposees = (nom: RegExp) => propositions().filter((e) => nom.test(e.textContent ?? ''))
const attendreProposee = async (nom: RegExp) => {
  await waitFor(() => expect(proposees(nom), `proposition ${nom}`).toHaveLength(1), { timeout: 3_000 })
  return proposees(nom)[0]
}

async function ouvrirRecherche(champsMoi: object, regles: Regles = {}, chemin = '/dossiers') {
  const serveur = fauxServeur({
    'GET /moi': [200, moi({ menus: ['dossiers', 'finance'], ...champsMoi })],
    'GET /utilisateurs': [200, [compte()]],
    [`GET ${FICHE}`]: [200, compte()],
    'GET /recherche': [200, []],
    ...regles,
  })
  await ouvrir(chemin)
  const [champ] = await champs(/^recherche globale$/i)
  await attendreStable()
  dejaLa = new Set(document.querySelectorAll(CLIQUABLES))
  const cherches = () =>
    serveur.appels
      .filter((a) => a.route === 'GET /recherche')
      .map((a) => new URL(a.url).searchParams.get('texte'))
  const taper = (valeur: string) => {
    champ.focus()
    fireEvent.change(champ, { target: { value: valeur } })
  }
  return { ...serveur, champ, taper, cherches }
}

describe('Où elle se trouve', () => {
  it.each(['/', '/dossiers', '/pilotage', '/utilisateurs', FICHE])('sur %s, une seule fois', async (chemin) => {
    await ouvrirRecherche(ADMIN, {}, chemin)
    expect(await champs(/^recherche globale$/i)).toHaveLength(1)
  })

  it('en espagnol : « Búsqueda global »', async () => {
    fauxServeur({ 'GET /moi': [200, moi({ langue: 'es', menus: ['dossiers'] })] })
    await ouvrir('/')
    expect(await champs(/^búsqueda global$/i)).toHaveLength(1)
  })
})

describe('R8 - pages du menu', () => {
  it('R8 - propose une page de son menu, sans accent ni majuscule, et l’ouvre', async () => {
    const { taper } = await ouvrirRecherche({})
    taper('REGLEMENTS')
    fireEvent.click(await attendreProposee(/factures et règlements/i))
    await attendrePage('/finance')
  })

  it('R8 - une page hors de son menu n’est ni proposée, ni annoncée comme masquée', async () => {
    const { taper, cherches } = await ouvrirRecherche({})
    for (const mot of ['pilotage', 'utilisateurs']) {
      taper(mot)
      await waitFor(() => expect(texte()).toMatch(RIEN), { timeout: 3_000 })
      expect(propositions().filter((e) => new RegExp(mot, 'i').test(e.textContent ?? ''))).toEqual([])
      expect(texte()).not.toMatch(/masqué|caché|accès|droits|autoris/i)
      await waitFor(() => expect(cherches()).toContain(mot))
    }
  })
})

describe('R8 - résultats du serveur', () => {
  it('R8 - les pages d’abord, puis les personnes, avec nom et e-mail', async () => {
    const { taper, cherches } = await ouvrirRecherche(ADMIN, {
      'GET /recherche': [200, [personne('Utila Fictive')]],
    })
    taper('util')
    const trouvee = await attendreProposee(/Utila Fictive/)
    expect(trouvee.textContent).toContain('utila@erp-essai.test')
    const noms = propositions().map((e) => e.textContent ?? '')
    const rang = (nom: RegExp) => noms.findIndex((n) => nom.test(n))
    expect(rang(/^utilisateurs/i)).toBeGreaterThanOrEqual(0)
    expect(rang(/^utilisateurs/i)).toBeLessThan(rang(/Utila Fictive/))
    expect(cherches()).toEqual(['util'])
    expect(texte()).not.toMatch(RIEN)

    fireEvent.click(trouvee)
    await attendrePage(FICHE)
  })

  it('le texte part tel quel : %, _, & et accents', async () => {
    const { taper, cherches } = await ouvrirRecherche(ADMIN)
    taper('é%_&a=b')
    await waitFor(() => expect(cherches()).toEqual(['é%_&a=b']), { timeout: 3_000 })
  })

  it('moins de 2 caractères : rien n’est demandé, et rien n’est dit introuvable', async () => {
    const { taper, cherches } = await ouvrirRecherche(ADMIN)
    for (const court of ['z', ' z ']) {
      taper(court)
      await pause(1_000)
      expect(cherches()).toEqual([])
    }
    expect(texte()).not.toMatch(RIEN)
    taper('zz')
    await waitFor(() => expect(cherches()).toEqual(['zz']), { timeout: 3_000 })
  })

  it('rien trouvé : le dit, mais seulement après la réponse', async () => {
    const { attente, liberer } = retenue()
    const { taper, cherches } = await ouvrirRecherche(ADMIN, {
      'GET /recherche': async () => {
        await attente
        return [200, []]
      },
    })
    taper('zzzz')
    await waitFor(() => expect(cherches()).toEqual(['zzzz']), { timeout: 3_000 })
    await pause(100)
    expect(texte()).not.toMatch(RIEN)
    liberer()
    await waitFor(() => expect(texte()).toMatch(RIEN))
  })

  it('une réponse lente n’écrase pas une plus récente', async () => {
    const { attente, liberer } = retenue()
    const { taper, cherches } = await ouvrirRecherche(ADMIN, {
      'GET /recherche': async (_corps, url) => {
        if (url.searchParams.get('texte') !== 'ka') return [200, [personne('Karim Fictif')]]
        await attente
        return [200, [personne('Kamal Ancien', '22222222-2222-4222-8222-222222222222')]]
      },
    })
    taper('ka')
    await waitFor(() => expect(cherches()).toEqual(['ka']), { timeout: 3_000 })
    taper('karim')
    await attendreProposee(/Karim Fictif/)
    liberer()
    await pause(200)
    expect(proposees(/Kamal Ancien/)).toEqual([])
    expect(proposees(/Karim Fictif/)).toHaveLength(1)
  })

  it('champ vidé : plus aucune proposition, même si la réponse arrive après', async () => {
    const { attente, liberer } = retenue()
    const { taper, cherches } = await ouvrirRecherche(ADMIN, {
      'GET /recherche': async () => {
        await attente
        return [200, [personne('Karim Fictif')]]
      },
    })
    taper('karim')
    await waitFor(() => expect(cherches()).toEqual(['karim']), { timeout: 3_000 })
    taper('')
    liberer()
    await pause(500)
    expect(proposees(/Karim Fictif/)).toEqual([])
    expect(texte()).not.toMatch(RIEN)
  })

  it.each<[string, Regles[string]]>([
    ['en panne', [500, { message: 'détail technique fictif' }]],
    [
      'injoignable',
      () => {
        throw new TypeError('ECONNREFUSED fictif')
      },
    ],
  ])('serveur %s : le dit, garde les pages du menu, ne dit pas « rien trouvé »', async (_cas, reponse) => {
    const { taper } = await ouvrirRecherche({}, { 'GET /recherche': reponse })
    expect(texte()).not.toMatch(/indisponible|réessay|échou|erreur/i)
    taper('factures')
    await waitFor(() => expect(texte()).toMatch(/indisponible|réessay|échou|erreur/i), { timeout: 3_000 })
    expect(texte()).not.toMatch(/technique|ECONNREFUSED/)
    expect(texte()).not.toMatch(RIEN)
    expect(proposees(/factures et règlements/i)).toHaveLength(1)
    expect(page()).toBe('/dossiers')
  })
})

describe('R10 - au clavier', () => {
  it('R10 - un résultat s’ouvre sans souris', async () => {
    const { champ, taper } = await ouvrirRecherche(ADMIN, {
      'GET /recherche': [200, [personne('Karim Fictif')]],
    })
    taper('karim')
    const trouve = await attendreProposee(/Karim Fictif/)
    fireEvent.keyDown(champ, { key: 'ArrowDown', code: 'ArrowDown' })
    const actif = document.activeElement as HTMLElement
    if (actif === champ && !champ.getAttribute('aria-activedescendant')) {
      // Sans flèches, le résultat doit s'atteindre avec Tab et s'activer avec Entrée.
      expect(trouve.matches('a[href], button')).toBe(true)
      expect(trouve.tabIndex).toBe(0)
      trouve.focus()
      fireEvent.click(trouve)
    } else if (fireEvent.keyDown(actif, { key: 'Enter', code: 'Enter' }) && actif.matches('a[href], button')) {
      // Le navigateur active lui-même un lien ou un bouton ; jsdom ne le fait pas.
      if (page() !== FICHE) fireEvent.click(actif)
    }
    await attendrePage(FICHE)
    expect(await screen.findByRole('heading', { level: 1, name: 'Karim Fictif' })).toBeTruthy()
  })

  /** Liste ouverte sur Karim Fictif, le champ ayant le focus. */
  async function ouvrirListe() {
    const outils = await ouvrirRecherche(ADMIN, { 'GET /recherche': [200, [personne('Karim Fictif')]] })
    outils.taper('karim')
    return { ...outils, trouve: await attendreProposee(/Karim Fictif/) }
  }
  const echap = (cible: Element) => fireEvent.keyDown(cible, { key: 'Escape', code: 'Escape' })
  const attendreFermee = () => waitFor(() => expect(proposees(/Karim Fictif/)).toEqual([]))

  it('R10 - Échap depuis un résultat ferme la liste et rend le focus au champ', async () => {
    const { champ, trouve } = await ouvrirListe()
    trouve.focus()
    expect(document.activeElement).toBe(trouve)
    echap(trouve)
    await attendreFermee()
    await pause(100)
    expect(proposees(/Karim Fictif/)).toEqual([])
    expect(document.activeElement).toBe(champ)
  })

  it('R10 - après Échap, un clic dans le champ rouvre la liste', async () => {
    const { champ } = await ouvrirListe()
    echap(champ)
    await attendreFermee()
    expect(document.activeElement).toBe(champ)
    // Le champ a déjà le focus : un vrai clic n'en donne pas un nouveau.
    fireEvent.pointerDown(champ)
    fireEvent.mouseDown(champ)
    fireEvent.pointerUp(champ)
    fireEvent.mouseUp(champ)
    fireEvent.click(champ)
    await attendreProposee(/Karim Fictif/)
  })

  it('R10 - Échap garde le texte saisi', async () => {
    const { champ } = await ouvrirListe()
    // Par défaut, le navigateur vide un champ de recherche ; jsdom ne le fait pas.
    expect(echap(champ), 'action par défaut annulée').toBe(false)
    await attendreFermee()
    expect(champ.value).toBe('karim')
  })

  it.each([
    ['une page du menu', 'factures', /factures et règlements/i, '/finance', 'Factures et règlements'],
    ['une personne', 'karim', /Karim Fictif/, FICHE, 'Karim Fictif'],
  ])('R10 - choisir %s amène le focus dans la nouvelle page', async (_cas, mot, nom, chemin, titre) => {
    const { taper } = await ouvrirRecherche(ADMIN, {
      'GET /recherche': (_corps, url) => [
        200,
        url.searchParams.get('texte') === 'karim' ? [personne('Karim Fictif')] : [],
      ],
    })
    taper(mot)
    const trouve = await attendreProposee(nom)
    trouve.focus()
    fireEvent.click(trouve)
    await attendrePage(chemin)
    const h1 = await screen.findByRole('heading', { level: 1, name: titre })
    await attendreStable()
    expect([h1.closest('main'), h1]).toContain(document.activeElement)
  })
})
