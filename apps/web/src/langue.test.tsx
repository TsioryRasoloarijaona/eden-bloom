import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  alerte,
  attendrePage,
  attendreStable,
  bouton,
  choisirLangue,
  cliquer,
  compte,
  fauxServeur,
  fermerPage,
  ID,
  langueAffichee,
  moi,
  navigateur,
  ouvrir,
  REFUS,
  type Regles,
  remplir,
  retenue,
} from './essais.ts'

// EBXV-18 : quelle langue s'affiche, et ce que fait le choix. Les textes eux-mêmes : espagnol.test.tsx.

afterEach(fermerPage)

const attendreLangue = (langue: 'fr' | 'es') => waitFor(() => expect(langueAffichee()).toBe(langue))
const valeurs = () => [...document.querySelectorAll('input')].map((champ) => champ.value)
const cochees = () => document.querySelectorAll('input:checked').length
const texte = () => document.body.textContent ?? ''

describe('R6 - langue de départ', () => {
  it.each([
    ['navigateur espagnol', ['es-ES', 'es'], undefined, 'es'],
    ['navigateur espagnol d’un autre pays', ['es-MX'], undefined, 'es'],
    ['navigateur français', ['fr-MA', 'fr'], undefined, 'fr'],
    ['navigateur dans une autre langue : français', ['en-US', 'en'], undefined, 'fr'],
    ['choix de l’appareil avant le navigateur', ['es-ES'], 'fr', 'fr'],
    ['choix de l’appareil, espagnol', ['fr-FR'], 'es', 'es'],
    ['choix illisible : navigateur', ['es-ES'], 'xx', 'es'],
  ])('R6 - sans session, %s', async (_cas, langues, choix, attendue) => {
    navigateur(...langues)
    if (choix) localStorage.setItem('langue', choix)
    fauxServeur({})
    await ouvrir('/connexion')
    await attendreStable()
    expect(langueAffichee()).toBe(attendue)
    expect(screen.queryAllByRole('button', { name: /^se connecter$/i })).toHaveLength(attendue === 'fr' ? 1 : 0)
  })

  it.each([
    ['le compte passe avant l’appareil et le navigateur', 'es', 'fr', 'fr-FR', 'es'],
    ['le compte français passe avant tout', 'fr', 'es', 'es-ES', 'fr'],
    ['compte sans choix : l’appareil', null, 'es', 'fr-FR', 'es'],
    ['compte et appareil sans choix : le navigateur', null, undefined, 'es-ES', 'es'],
  ])('R6 - connecté, %s', async (_cas, langue, appareil, langueNavigateur, attendue) => {
    navigateur(langueNavigateur)
    if (appareil) localStorage.setItem('langue', appareil)
    fauxServeur({ 'GET /moi': [200, moi({ langue })] })
    await ouvrir('/')
    await screen.findAllByText(/Amina Fictive/)
    await attendreLangue(attendue as 'fr' | 'es')
    await attendreStable()
    expect(/bonjour/i.test(texte())).toBe(attendue === 'fr')
  })
})

describe('R6 - choisir avant la connexion', () => {
  it('R6 - effet immédiat, saisie conservée, choix gardé sur l’appareil, rien d’envoyé', async () => {
    const { appels } = fauxServeur({})
    await ouvrir('/connexion')
    await remplir(/e-?mail/i, 'amina@erp-essai.test')
    await remplir(/^mot de passe/i, 'Saisie-fictive-1')
    const titre = document.title
    await choisirLangue('Español')
    await attendreLangue('es')
    expect(valeurs()).toEqual(expect.arrayContaining(['amina@erp-essai.test', 'Saisie-fictive-1']))
    expect(localStorage.getItem('langue')).toBe('es')
    expect(document.title).not.toBe(titre)
    expect(screen.queryByRole('button', { name: /^se connecter$/i })).toBeNull()
    expect(appels.map((a) => a.route)).not.toContain('PUT /moi/langue')

    await choisirLangue('Français')
    await attendreLangue('fr')
    expect(await bouton(/^se connecter$/i)).toBeTruthy()
    expect(document.title).toBe(titre)
  })

  it.each(['/activation#jeton=jeton-fictif', '/code'])('R6 - le choix existe aussi sur %s', async (chemin) => {
    fauxServeur({})
    await ouvrir(chemin)
    await choisirLangue('Español')
    await attendreLangue('es')
  })

  it.each([
    ['reste si le compte n’a pas de langue', null, 'es'],
    ['cède à la langue du compte', 'fr', 'fr'],
  ])('R6 - après la connexion, le choix %s', async (_cas, langue, attendue) => {
    let connecte = false
    fauxServeur({
      'GET /moi': () => (connecte ? [200, moi({ langue })] : REFUS),
      'POST /connexion': () => {
        connecte = true
        return [200, { etape: 'connecte' }]
      },
      'PUT /moi/langue': [204],
    })
    await ouvrir('/connexion')
    await choisirLangue('Español')
    await attendreLangue('es')
    fireEvent.submit(document.querySelector('form')!)
    await attendrePage('/')
    await screen.findAllByText(/Amina Fictive/)
    await attendreLangue(attendue as 'fr' | 'es')
  })

  it('R5 - un message d’erreur déjà affiché ne reste pas en français', async () => {
    fauxServeur({})
    await ouvrir('/connexion')
    await remplir(/e-?mail/i, 'amina@erp-essai.test')
    await remplir(/^mot de passe/i, 'Saisie-fictive-1')
    await cliquer(/^se connecter$/i)
    const message = await alerte()
    await choisirLangue('Español')
    await attendreLangue('es')
    expect(texte()).not.toContain(message)
  })
})

it('R5 - en espagnol, l’exemple d’e-mail est aussi en espagnol', async () => {
  localStorage.setItem('langue', 'es')
  fauxServeur({})
  await ouvrir('/connexion')
  await attendreStable()
  fireEvent.change(document.querySelector('input[type="email"]')!, { target: { value: 'amina' } })
  fireEvent.click(document.querySelector('button[type="submit"]')!)
  await waitFor(() => expect(texte()).toMatch(/\S+@\S+\.com/))
  expect(texte()).toContain('nombre@empresa.com')
  expect(texte()).not.toContain('nom@societe.com')
})

describe('R6 - choisir une fois connecté', () => {
  const FICHE = `/utilisateurs/${ID}`
  const serveurAdmin = (regles: Regles) =>
    fauxServeur({
      'GET /moi': [200, moi({ administrateur: true, langue: 'fr' })],
      'GET /utilisateurs': [200, [compte()]],
      [`GET ${FICHE}`]: [200, compte()],
      ...regles,
    })

  it('R6 - effet immédiat, sans attendre le serveur ; le compte garde le choix', async () => {
    const { attente, liberer } = retenue()
    let gardee = 'fr'
    const regles: Regles = {
      'GET /moi': () => [200, moi({ administrateur: true, langue: gardee })],
      'PUT /moi/langue': async ({ langue }) => {
        await attente
        gardee = langue
        return [204]
      },
    }
    const { corpsDe } = serveurAdmin(regles)
    await ouvrir('/')
    await choisirLangue('Español')
    await attendreLangue('es')
    await waitFor(() => expect(corpsDe('PUT /moi/langue')).toEqual([{ langue: 'es' }]))
    liberer()
    await attendreStable()
    expect(langueAffichee()).toBe('es')

    // Un autre appareil, sans choix local : la langue suit la personne.
    await fermerPage()
    serveurAdmin(regles)
    await ouvrir('/')
    await attendreStable()
    expect(langueAffichee()).toBe('es')
    expect(texte()).not.toMatch(/bonjour/i)
  })

  it.each<[string, Regles[string]]>([
    ['refus du serveur', [500, { message: 'détail technique fictif' }]],
    [
      'API injoignable',
      () => {
        throw new TypeError('ECONNREFUSED fictif')
      },
    ],
  ])('R6 - %s : l’ancienne langue revient, avec un message', async (_cas, reponse) => {
    const { corpsDe } = serveurAdmin({ 'PUT /moi/langue': reponse })
    await ouvrir('/utilisateurs')
    await screen.findByText('Karim Fictif')
    await choisirLangue('Español')
    await waitFor(() => expect(corpsDe('PUT /moi/langue')).toHaveLength(1))
    expect(await alerte()).not.toMatch(/technique|ECONNREFUSED/)
    await attendreLangue('fr')
    expect(await bouton(/nouveau compte/i)).toBeTruthy()
    await attendreStable()
    expect(langueAffichee()).toBe('fr')
  })

  it('R6 - session expirée : retour à la connexion', async () => {
    const { regles, corpsDe } = serveurAdmin({})
    await ouvrir('/utilisateurs')
    await screen.findByText('Karim Fictif')
    regles['GET /moi'] = REFUS
    regles['PUT /moi/langue'] = REFUS
    await choisirLangue('Español')
    await waitFor(() => expect(corpsDe('PUT /moi/langue')).toHaveLength(1))
    await attendrePage('/connexion')
  })

  it('la saisie d’un nouveau compte est conservée', async () => {
    serveurAdmin({ 'PUT /moi/langue': [204] })
    await ouvrir('/utilisateurs')
    await cliquer(/nouveau compte/i)
    await remplir(/^nom/i, 'Nora Fictive')
    await remplir(/e-?mail/i, 'nora@erp-essai.test')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Eden Bloom' }))
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Achats' }))
    const avant = cochees()
    await choisirLangue('Español')
    await attendreLangue('es')
    await attendreStable()
    expect(valeurs()).toEqual(expect.arrayContaining(['Nora Fictive', 'nora@erp-essai.test']))
    expect(cochees()).toBe(avant)
  })

  it('la saisie d’une fiche est conservée, même si le changement échoue', async () => {
    serveurAdmin({ 'PUT /moi/langue': [500, { message: 'x' }] })
    await ouvrir(FICHE)
    await remplir(/^nom/i, 'Karim Bis')
    await choisirLangue('Español')
    await alerte()
    await attendreLangue('fr')
    expect(valeurs()).toContain('Karim Bis')
  })
})
