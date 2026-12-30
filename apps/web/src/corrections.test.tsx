import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  attendrePage,
  bouton,
  cliquer,
  cliquerEtConfirmer,
  compte,
  DEUX_SOCIETES,
  fauxServeur,
  fermerPage,
  ID,
  LIEN,
  moi,
  ouvrir,
  remplir,
} from './essais.ts'

const FICHE = `/utilisateurs/${ID}`
const EXPIRE = '2099-01-02T10:00:00.000Z'
const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
const URI = `otpauth://totp/ERP:amina?secret=${SECRET}&issuer=ERP`
const copier = vi.fn<(texte: string) => Promise<void>>()

beforeEach(() => {
  copier.mockReset().mockResolvedValue()
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: copier }, configurable: true })
})
afterEach(fermerPage)

const serveurAdmin = (regles: Parameters<typeof fauxServeur>[0] = {}) =>
  fauxServeur({
    'GET /moi': [200, moi({ administrateur: true, sensible: true })],
    'GET /utilisateurs': [200, [compte()]],
    [`GET ${FICHE}`]: [200, compte()],
    'POST /deconnexion': [204],
    ...regles,
  })

const serveurSansCode = () =>
  fauxServeur({
    'GET /moi': [200, moi({ etape: 'configurer-code', sensible: true })],
    'POST /moi/code/preparer': [200, { secret: SECRET, uri: URI }],
    'POST /deconnexion': [204],
  })

const section = () => screen.findByRole('region', { name: /lien à transmettre/i })

describe('Lien à transmettre', () => {
  it('« Lien copié » disparaît quand un nouveau lien le remplace', async () => {
    let numero = 0
    const { corpsDe } = serveurAdmin({
      [`POST ${FICHE}/lien`]: () => [200, { lienActivation: `${LIEN}${++numero}`, expireLe: EXPIRE }],
    })
    const creer = (n: number) =>
      cliquerEtConfirmer(/nouveau lien/i, () => corpsDe(`POST ${FICHE}/lien`).length === n)
    await ouvrir(FICHE)
    await creer(1)
    await cliquer(/^copier/i)
    expect(await screen.findByText(/lien copié/i)).toBeTruthy()
    expect(copier).toHaveBeenCalledWith(`${LIEN}1`)

    await creer(2)
    await screen.findByDisplayValue(`${LIEN}2`)
    expect(screen.queryByText(/lien copié/i)).toBeNull()
  })

  it('un compte désactivé entre-temps est expliqué', async () => {
    const { corpsDe } = serveurAdmin({ [`POST ${FICHE}/lien`]: [409, { message: 'x' }] })
    await ouvrir(FICHE)
    await cliquerEtConfirmer(/nouveau lien/i, () => corpsDe(`POST ${FICHE}/lien`).length === 1)
    expect((await screen.findByRole('alert')).textContent).toMatch(/désactivé/i)
  })
})

describe('Focus au clavier', () => {
  /** Comme une personne au clavier : le bouton a le focus quand il est activé. */
  async function activer(nom: RegExp) {
    const cible = await bouton(nom)
    cible.focus()
    fireEvent.click(cible)
  }

  it('reste après « Nouveau compte », puis « Annuler »', async () => {
    serveurAdmin()
    await ouvrir('/utilisateurs')
    await activer(/nouveau compte/i)
    await screen.findByLabelText(/e-?mail/i)
    expect(document.activeElement).not.toBe(document.body)
    await activer(/annuler/i)
    await waitFor(() => expect(screen.queryByLabelText(/e-?mail/i)).toBeNull())
    expect(document.activeElement).toBe(await bouton(/nouveau compte/i))
  })

  it('va au lien après « Créer le compte »', async () => {
    serveurAdmin({
      'POST /utilisateurs': [
        201,
        { utilisateur: compte({ nom: 'Nora Fictive' }), lienActivation: LIEN, expireLe: EXPIRE },
      ],
    })
    await ouvrir('/utilisateurs')
    await activer(/nouveau compte/i)
    await remplir(/e-?mail/i, 'nora@erp-essai.test')
    await remplir(/^nom/i, 'Nora Fictive')
    fireEvent.click(screen.getByLabelText(/Eden Bloom/))
    await activer(/créer le compte/i)
    const lien = await section()
    await waitFor(() => expect(document.activeElement).toBe(lien))
  })
})

describe('Configuration du code au téléphone', () => {
  it('propose d’ouvrir l’application et de copier la clé sans espaces', async () => {
    serveurSansCode()
    await ouvrir('/code')
    const lien = await screen.findByRole('link', { name: /ouvrir mon application de codes/i })
    expect(lien.getAttribute('href')).toBe(URI)
    await cliquer(/copier la clé/i)
    expect(copier).toHaveBeenCalledWith(SECRET)
  })
})

describe('Se déconnecter', () => {
  it('depuis la configuration du code', async () => {
    const { corpsDe } = serveurSansCode()
    await ouvrir('/code')
    await cliquer(/se déconnecter/i)
    await attendrePage('/connexion')
    expect(corpsDe('POST /deconnexion')).toHaveLength(1)
  })

  it('depuis le choix de la société', async () => {
    const { corpsDe } = serveurAdmin({
      'GET /moi': [200, moi({ societes: DEUX_SOCIETES, societeActive: null })],
    })
    await ouvrir('/societe')
    await cliquer(/se déconnecter/i)
    await attendrePage('/connexion')
    expect(corpsDe('POST /deconnexion')).toHaveLength(1)
  })
})

describe('Attente visible', () => {
  /** Retient les réponses de cette route jusqu'à liberer(). */
  function retenir(route: string) {
    const reel = globalThis.fetch
    let liberer = () => {}
    const attente = new Promise<void>((finir) => (liberer = finir))
    vi.stubGlobal('fetch', async (cible: Request) => {
      if (`${cible.method} ${new URL(cible.url).pathname}` === route) await attente
      return reel(cible)
    })
    return () => liberer()
  }

  it('en changeant de page', async () => {
    serveurAdmin()
    const liberer = retenir('GET /utilisateurs')
    await ouvrir('/')
    await screen.findByText(/système opérationnel/i)
    fireEvent.click(screen.getAllByRole('link', { name: /utilisateurs/i })[0])
    expect(await screen.findByText(/chargement/i)).toBeTruthy()
    liberer()
    await screen.findByText(/Karim Fictif/)
    await waitFor(() => expect(screen.queryByText(/chargement/i)).toBeNull())
  })

  it('sur le bouton en cours, et lui seul', async () => {
    serveurAdmin({ [`PATCH ${FICHE}`]: [200, compte({ nom: 'Karim Bis', version: 4 })] })
    const liberer = retenir(`PATCH ${FICHE}`)
    await ouvrir(FICHE)
    await remplir(/^nom/i, 'Karim Bis')
    await cliquer(/enregistrer/i)
    const enCours = () => screen.getAllByRole('button').filter((b) => b.getAttribute('aria-busy') === 'true')
    await waitFor(() => expect(enCours()).toEqual([screen.getByRole('button', { name: /enregistrer/i })]))
    expect(enCours()[0].querySelector('[data-attente]')).toBeTruthy()
    liberer()
    await screen.findByText(/modification enregistrée/i)
    expect(enCours()).toEqual([])
  })
})
