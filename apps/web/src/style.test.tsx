import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bouton, champs, cliquer, compte, fauxServeur, fermerPage, ID, LIEN, moi, ouvrir, remplir } from './essais.ts'

afterEach(fermerPage)

describe('Liste des utilisateurs', () => {
  const LUCIA = '22222222-2222-4222-8222-222222222222'

  let regles: ReturnType<typeof fauxServeur>['regles']

  beforeEach(async () => {
    ;({ regles } = fauxServeur({
      'GET /moi': [200, moi({ administrateur: true, sensible: true })],
      'GET /utilisateurs': [
        200,
        [
          compte(),
          compte({ id: LUCIA, nom: 'Lucía Ficticia', email: 'compta@erp-essai.test', actif: false }),
        ],
      ],
    }))
    await ouvrir('/utilisateurs')
    await screen.findByText('Karim Fictif')
  })

  it('le compte créé est visible même si la liste était filtrée', async () => {
    regles['POST /utilisateurs'] = [
      201,
      { utilisateur: compte({ nom: 'Nora Fictive' }), lienActivation: LIEN, expireLe: '2099-01-02T10:00:00.000Z' },
    ]
    await cliquer(/^Désactivés/)
    await cliquer(/nouveau compte/i)
    await remplir(/^nom/i, 'Nora Fictive')
    await remplir(/e-?mail/i, 'nora@erp-essai.test')
    fireEvent.click((await champs(/Eden Bloom/))[0])
    await cliquer(/créer le compte/i)
    await screen.findByDisplayValue(LIEN)
    expect(noms()).toHaveLength(2)
  })

  const noms = () => screen.queryAllByRole('link', { name: /Karim|Lucía/ }).map((l) => l.textContent)

  it.each([
    ['le nom, sans accent ni majuscule', ' lucia ', ['Lucía Ficticia']],
    ['l’e-mail', 'KARIM@erp', ['Karim Fictif']],
    ['un texte commun', 'erp-essai', ['Karim Fictif', 'Lucía Ficticia']],
  ])('cherche dans %s', async (_cas, texte, attendus) => {
    await remplir(/chercher/i, texte)
    expect(noms()).toEqual(attendus)
  })

  it('filtre par accès, avec le nombre de comptes', async () => {
    await cliquer(/^Actifs 1$/)
    expect(noms()).toEqual(['Karim Fictif'])
    await cliquer(/^Désactivés 1$/)
    expect(noms()).toEqual(['Lucía Ficticia'])
    expect((await bouton(/^Désactivés/)).getAttribute('aria-pressed')).toBe('true')
  })

  it('sans résultat, « Tout afficher » rend la liste et le focus', async () => {
    await cliquer(/^Actifs/)
    await remplir(/chercher/i, 'lucia')
    expect(noms()).toEqual([])
    await cliquer(/tout afficher/i)
    expect(noms()).toHaveLength(2)
    expect(document.activeElement).toBe((await champs(/chercher/i))[0])
  })
})

describe('Fiche', () => {
  const FICHE = `/utilisateurs/${ID}`

  it('après « Enregistrer », le bouton garde le focus et la zone de message reste la même', async () => {
    fauxServeur({
      'GET /moi': [200, moi({ administrateur: true, sensible: true })],
      [`GET ${FICHE}`]: [200, compte()],
      [`PATCH ${FICHE}`]: [200, compte({ nom: 'Karim Bis', version: 4 })],
    })
    await ouvrir(FICHE)
    await remplir(/^nom/i, 'Karim Bis')
    const enregistrer = await bouton(/enregistrer/i)
    const zones = screen.getAllByRole('status')
    enregistrer.focus()
    fireEvent.click(enregistrer)
    // La zone existait avant le message : un lecteur d'écran l'annonce.
    expect(zones).toContain(await screen.findByText(/modification enregistrée/i))
    expect(document.activeElement).toBe(enregistrer)
  })
})

describe('Menu sur téléphone', () => {
  it('Échap le ferme et rend le focus au bouton', async () => {
    fauxServeur({ 'GET /moi': [200, moi()] })
    await ouvrir('/')
    const menu = await bouton(/^menu$/i)
    fireEvent.click(menu)
    await waitFor(() => expect(menu.getAttribute('aria-expanded')).toBe('true'))
    fireEvent.keyDown(document.body, { key: 'Escape' })
    await waitFor(() => expect(menu.getAttribute('aria-expanded')).toBe('false'))
    expect(document.activeElement).toBe(menu)
  })
})

describe('Champs', () => {
  beforeEach(async () => {
    fauxServeur({})
    await ouvrir('/connexion')
  })

  it('un champ vide ou mal écrit est expliqué sous le champ, le premier reçoit le focus', async () => {
    const [email] = await champs(/e-?mail/i)
    await cliquer(/se connecter/i)
    expect(await screen.findAllByText(/obligatoire/i)).toHaveLength(2)
    expect(document.activeElement).toBe(email)
    expect(email.getAttribute('aria-invalid')).toBe('true')

    fireEvent.input(email, { target: { value: 'amina' } })
    await waitFor(() => expect(screen.getAllByText(/obligatoire/i)).toHaveLength(1))
    await cliquer(/se connecter/i)
    expect(await screen.findByText(/e-mail complet/i)).toBeTruthy()
  })

  it('le mot de passe se montre et se cache', async () => {
    const [champ] = await champs(/^mot de passe/i)
    await cliquer(/afficher : mot de passe/i)
    expect(champ.type).toBe('text')
    await cliquer(/afficher : mot de passe/i)
    expect(champ.type).toBe('password')
  })
})
