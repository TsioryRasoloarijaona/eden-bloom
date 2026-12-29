import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { alerte, cliquer, compte, fauxServeur, fermerPage, ID, LIEN, moi, ouvrir, remplir } from './essais.ts'

// EBXV-12 : rôles sur la fiche, à la création et dans la liste. Les règles sont contrôlées par l'API.

afterEach(fermerPage)

type Role = { societe: string; role: string }
type Corps = { version?: number; societes?: string[]; roles?: Role[] }

const FICHE = `/utilisateurs/${ID}`
const EB = 'Rôles Eden Bloom'
const VX = 'Rôles Veggie X'
const DIRECTION = [
  { societe: 'EB', role: 'direction' },
  { societe: 'VX', role: 'direction' },
]

const serveurAdmin = (regles: Parameters<typeof fauxServeur>[0] = {}) =>
  fauxServeur({
    'GET /moi': [200, moi({ administrateur: true, sensible: true })],
    'GET /utilisateurs': [200, [compte()]],
    'POST /utilisateurs': [
      201,
      { utilisateur: compte({ nom: 'Nora Fictive' }), lienActivation: LIEN, expireLe: '2099-01-02T10:00:00.000Z' },
    ],
    ...regles,
  })

const caseDe = (nom: string) => screen.findByRole<HTMLInputElement>('checkbox', { name: nom })
const groupe = (nom: string) => screen.findByRole('group', { name: nom })
const caseRole = async (nomGroupe: string, role: string) =>
  within(await groupe(nomGroupe)).getByRole<HTMLInputElement>('checkbox', { name: role })
const clic = async (cible: Promise<HTMLInputElement>) => fireEvent.click(await cible)

/** R12 : case bloquée, avec une explication reliée à elle, visible, qui nomme l'autre rôle. */
async function attendreBloquee(cible: () => Promise<HTMLInputElement>, autreRole: RegExp) {
  await waitFor(async () => expect((await cible()).disabled).toBe(true))
  const champ = await cible()
  expect(champ.checked).toBe(false)
  const aides = (champ.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .flatMap((id) => document.getElementById(id) ?? [])
  // Une case bloquée ne prend pas le focus : l'explication doit se lire à l'écran.
  const lisibles = aides.filter((aide) => !aide.closest('.sr-only, .hidden, [hidden], [aria-hidden="true"]'))
  expect(lisibles.map((aide) => aide.textContent).join(' ')).toMatch(autreRole)
}

async function attendreLibre(cible: () => Promise<HTMLInputElement>) {
  await waitFor(async () => expect((await cible()).disabled).toBe(false))
}

const qualite = () => caseRole(EB, 'Qualité')
const direction = () => caseDe('Direction')

/** L'ordre d'envoi est libre : l'API trie. */
const tries = (roles: Role[] = []) =>
  roles.toSorted((a, b) => `${a.societe} ${a.role}`.localeCompare(`${b.societe} ${b.role}`))

describe('Création d’un compte', () => {
  async function ouvrirCreation(regles?: Parameters<typeof fauxServeur>[0]) {
    const serveur = serveurAdmin(regles)
    await ouvrir('/utilisateurs')
    await cliquer(/nouveau compte/i)
    await remplir(/^nom/i, 'Nora Fictive')
    await remplir(/e-?mail/i, 'nora@erp-essai.test')
    return serveur
  }

  async function creer({ corpsDe }: ReturnType<typeof fauxServeur>) {
    await cliquer(/créer le compte/i)
    await waitFor(() => expect(corpsDe('POST /utilisateurs')).toHaveLength(1))
    return corpsDe('POST /utilisateurs')[0] as Corps
  }

  it('R2 - chaque société cochée montre ses rôles, et seulement les siens', async () => {
    await ouvrirCreation()
    await caseDe('Direction')
    expect(screen.queryByRole('group', { name: EB })).toBeNull()
    expect(screen.queryByRole('group', { name: VX })).toBeNull()

    const nomsDes = async (nom: string) =>
      within(await groupe(nom)).getAllByRole('checkbox').map((c) => c.closest('label')?.textContent?.trim()).toSorted()
    await clic(caseDe('Eden Bloom'))
    expect(await nomsDes(EB)).toEqual(['Achats', 'Finance', 'Logistique', 'Qualité', 'Station'])
    expect(screen.queryByRole('group', { name: VX })).toBeNull()

    await clic(caseDe('Veggie X'))
    expect(await nomsDes(VX)).toEqual(['Commercial', 'Finance', 'Logistique'])
  })

  it('R1 - envoie plusieurs rôles, chacun avec sa société', async () => {
    const serveur = await ouvrirCreation()
    await clic(caseDe('Eden Bloom'))
    await clic(caseDe('Veggie X'))
    await clic(caseRole(EB, 'Achats'))
    await clic(caseRole(EB, 'Qualité'))
    await clic(caseRole(VX, 'Logistique'))
    const corps = await creer(serveur)
    expect(tries(corps.roles)).toEqual([
      { societe: 'EB', role: 'achats' },
      { societe: 'EB', role: 'qualite' },
      { societe: 'VX', role: 'logistique' },
    ])
  })

  it('R4 - sans rôle coché, « roles » est absent de l’envoi', async () => {
    const serveur = await ouvrirCreation()
    await clic(caseDe('Eden Bloom'))
    await clic(caseRole(EB, 'Achats'))
    await clic(caseRole(EB, 'Achats'))
    expect(await creer(serveur)).not.toHaveProperty('roles')
  })

  it('R2 - décocher une société retire ses rôles de l’envoi', async () => {
    const serveur = await ouvrirCreation()
    await clic(caseDe('Eden Bloom'))
    await clic(caseDe('Veggie X'))
    await clic(caseRole(EB, 'Station'))
    await clic(caseRole(VX, 'Commercial'))
    await clic(caseDe('Veggie X'))
    await waitFor(() => expect(screen.queryByRole('group', { name: VX })).toBeNull())
    expect(await creer(serveur)).toMatchObject({
      societes: ['EB'],
      roles: [{ societe: 'EB', role: 'station' }],
    })
  })

  it('R3 - « Direction » coche les deux sociétés et part pour les deux', async () => {
    const serveur = await ouvrirCreation()
    await clic(caseDe('Direction'))
    await waitFor(async () => {
      expect((await caseDe('Eden Bloom')).checked).toBe(true)
      expect((await caseDe('Veggie X')).checked).toBe(true)
    })
    const corps = await creer(serveur)
    expect(corps.societes?.toSorted()).toEqual(['EB', 'VX'])
    expect(tries(corps.roles)).toEqual(DIRECTION)
  })

  it('R3 - jamais « Direction » avec une seule société', async () => {
    const serveur = await ouvrirCreation()
    await clic(caseDe('Direction'))
    await waitFor(async () => expect((await caseDe('Veggie X')).checked).toBe(true))
    // L'écran peut refuser ce clic ou décocher « Direction » : les deux conviennent.
    await clic(caseDe('Veggie X'))
    await waitFor(async () =>
      expect((await caseDe('Direction')).checked).toBe((await caseDe('Veggie X')).checked),
    )
    const corps = await creer(serveur)
    expect(tries(corps.roles)).toEqual(corps.societes?.length === 2 ? DIRECTION : [])
  })

  it('R12 - « Direction » cochée bloque « Qualité » en le disant ; décochée, la débloque', async () => {
    const serveur = await ouvrirCreation()
    await clic(caseDe('Eden Bloom'))
    await attendreLibre(qualite)
    await clic(direction())
    await attendreBloquee(qualite, /direction/i)
    expect((await direction()).disabled).toBe(false)
    expect((await caseRole(EB, 'Achats')).disabled).toBe(false)

    await clic(direction())
    await attendreLibre(qualite)
    await clic(qualite())
    expect(tries((await creer(serveur)).roles)).toEqual([{ societe: 'EB', role: 'qualite' }])
  })

  it('R12 - « Qualité » cochée bloque « Direction » en le disant ; décochée, la débloque', async () => {
    const serveur = await ouvrirCreation()
    await clic(caseDe('Eden Bloom'))
    await attendreLibre(direction)
    await clic(qualite())
    await attendreBloquee(direction, /qualité/i)
    expect((await qualite()).disabled).toBe(false)

    await clic(qualite())
    await attendreLibre(direction)
    await clic(direction())
    expect(tries((await creer(serveur)).roles)).toEqual(DIRECTION)
  })

  it('R12 - décocher une société débloque la case que son rôle bloquait', async () => {
    await ouvrirCreation()
    await clic(direction())
    await attendreBloquee(qualite, /direction/i)
    await clic(caseDe('Veggie X'))
    await attendreLibre(qualite)

    await clic(qualite())
    await attendreBloquee(direction, /qualité/i)
    await clic(caseDe('Eden Bloom'))
    await attendreLibre(direction)
  })

  it('R2 - un refus du serveur est affiché, les rôles restent cochés', async () => {
    await ouvrirCreation({ 'POST /utilisateurs': [400, { message: 'détail technique fictif' }] })
    await clic(caseDe('Eden Bloom'))
    await clic(caseRole(EB, 'Qualité'))
    await cliquer(/créer le compte/i)
    expect(await alerte()).not.toContain('technique')
    expect((await caseRole(EB, 'Qualité')).checked).toBe(true)
  })
})

describe('Fiche d’un compte', () => {
  async function ouvrirFiche(champs: object) {
    const serveur = serveurAdmin({
      [`GET ${FICHE}`]: [200, compte(champs)],
      [`PATCH ${FICHE}`]: (corps) => [200, compte({ ...champs, ...corps, version: 4 })],
    })
    await ouvrir(FICHE)
    await caseDe('Direction')
    return serveur
  }

  async function enregistrer({ corpsDe }: ReturnType<typeof fauxServeur>) {
    await cliquer(/enregistrer/i)
    await waitFor(() => expect(corpsDe(`PATCH ${FICHE}`)).toHaveLength(1))
    return corpsDe(`PATCH ${FICHE}`)[0] as Corps
  }

  const ACHATS = { societes: ['EB'], roles: [{ societe: 'EB', role: 'achats' }] }

  it('R1 - montre les rôles du compte, dans leur société', async () => {
    await ouvrirFiche({
      societes: ['EB', 'VX'],
      roles: [
        { societe: 'EB', role: 'achats' },
        { societe: 'VX', role: 'logistique' },
      ],
    })
    expect((await caseRole(EB, 'Achats')).checked).toBe(true)
    expect((await caseRole(EB, 'Logistique')).checked).toBe(false)
    expect((await caseRole(VX, 'Logistique')).checked).toBe(true)
    expect((await caseDe('Direction')).checked).toBe(false)
  })

  it('R1 - remplacer un rôle par un autre envoie la nouvelle liste et la version', async () => {
    const serveur = await ouvrirFiche(ACHATS)
    await clic(caseRole(EB, 'Achats'))
    await clic(caseRole(EB, 'Station'))
    expect(await enregistrer(serveur)).toMatchObject({
      version: 3,
      roles: [{ societe: 'EB', role: 'station' }],
    })
    await screen.findByText(/modification enregistrée/i)
    expect((await caseRole(EB, 'Station')).checked).toBe(true)
    expect((await caseRole(EB, 'Achats')).checked).toBe(false)
  })

  it('R10 - retirer le dernier rôle envoie une liste vide', async () => {
    const serveur = await ouvrirFiche(ACHATS)
    await clic(caseRole(EB, 'Achats'))
    expect(await enregistrer(serveur)).toMatchObject({ version: 3, roles: [] })
  })

  it('R1 - changer seulement le nom n’envoie pas les rôles', async () => {
    const serveur = await ouvrirFiche(ACHATS)
    expect((await caseRole(EB, 'Achats')).checked).toBe(true)
    await remplir(/^nom/i, 'Karim Bis')
    expect(await enregistrer(serveur)).toEqual({ version: 3, nom: 'Karim Bis' })
  })

  it('R2 - décocher une société retire ses rôles', async () => {
    const serveur = await ouvrirFiche({
      societes: ['EB', 'VX'],
      roles: [...ACHATS.roles, { societe: 'VX', role: 'commercial' }],
    })
    expect((await caseRole(VX, 'Commercial')).checked).toBe(true)
    await clic(caseDe('Veggie X'))
    const corps = await enregistrer(serveur)
    expect(corps.societes).toEqual(['EB'])
    // Sans « roles », l'API retire elle-même ceux de la société.
    expect(corps.roles ?? ACHATS.roles).toEqual(ACHATS.roles)
  })

  it('R3 - « Direction » est cochée, et se retire des deux sociétés à la fois', async () => {
    const serveur = await ouvrirFiche({ societes: ['EB', 'VX'], sensible: true, roles: DIRECTION })
    expect((await caseDe('Direction')).checked).toBe(true)
    await clic(caseDe('Direction'))
    expect(await enregistrer(serveur)).toMatchObject({ version: 3, roles: [] })
  })

  const QUALITE = [{ societe: 'EB', role: 'qualite' }]

  it.each([
    ['Direction', DIRECTION, qualite, /direction/i],
    ['Qualité', QUALITE, direction, /qualité/i],
  ] as const)('R12 - un compte « %s » ouvre avec l’autre case bloquée', async (_nom, roles, autre, motif) => {
    await ouvrirFiche({ societes: ['EB', 'VX'], roles })
    await attendreBloquee(autre, motif)
  })

  // Cumul écrit avant la règle : l'écran doit permettre d'en sortir.
  it.each([
    ['Qualité', qualite, direction, DIRECTION, /direction/i],
    ['Direction', direction, qualite, QUALITE, /qualité/i],
  ] as const)(
    'R12 - les deux déjà cochées : « %s » se décoche, puis se bloque',
    async (_nom, retiree, gardee, roles, motif) => {
      const serveur = await ouvrirFiche({
        societes: ['EB', 'VX'],
        sensible: true,
        roles: [...DIRECTION, ...QUALITE],
      })
      for (const cible of [retiree, gardee]) {
        expect((await cible()).checked).toBe(true)
        expect((await cible()).disabled).toBe(false)
      }
      await clic(retiree())
      await attendreBloquee(retiree, motif)
      expect((await gardee()).checked).toBe(true)
      expect((await gardee()).disabled).toBe(false)
      expect(tries((await enregistrer(serveur)).roles)).toEqual(roles)
    },
  )
})

describe('Liste des utilisateurs', () => {
  const autre = (chiffre: string, champs: object) =>
    compte({ id: `${chiffre.repeat(8)}-2222-4222-8222-222222222222`, ...champs })

  beforeEach(async () => {
    serveurAdmin({
      'GET /utilisateurs': [
        200,
        [
          compte({
            roles: [
              { societe: 'EB', role: 'achats' },
              { societe: 'EB', role: 'qualite' },
            ],
          }),
          autre('2', {
            nom: 'Lucia Ficticia',
            societes: ['VX'],
            actif: false,
            roles: [{ societe: 'VX', role: 'commercial' }],
          }),
          autre('3', { nom: 'Dina Fictive', societes: ['EB', 'VX'], sensible: true, roles: DIRECTION }),
          autre('4', { nom: 'Sami Fictif', administrateur: true, sensible: true }),
        ],
      ],
    })
    await ouvrir('/utilisateurs')
    await screen.findByRole('link', { name: 'Karim Fictif' })
  })

  const TOUS = ['Karim Fictif', 'Lucia Ficticia', 'Dina Fictive', 'Sami Fictif']
  const noms = () => screen.queryAllByRole('link', { name: /Ficti/ }).map((l) => l.textContent)

  /** Liste déroulante ou boutons : le choix appartient à l'écran. */
  function filtrerParRole(role: string) {
    const nom = new RegExp(`^${role}`)
    const liste = screen.queryByRole('combobox', { name: /rôle/i })
    if (liste) {
      const option = within(liste).getByRole<HTMLOptionElement>('option', { name: nom })
      fireEvent.change(liste, { target: { value: option.value } })
    } else {
      fireEvent.click(within(screen.getByRole('group', { name: /rôle/i })).getByRole('button', { name: nom }))
    }
  }

  it('R1 - une colonne donne les rôles de chacun', () => {
    const colonne = screen
      .getAllByRole('columnheader')
      .indexOf(screen.getByRole('columnheader', { name: /rôle/i }))
    const roles = (nom: string) =>
      within(screen.getByRole('link', { name: nom }).closest('tr')!).getAllByRole('cell')[colonne].textContent
    expect(roles('Karim Fictif')).toMatch(/Achats.*Qualité|Qualité.*Achats/)
    expect(roles('Lucia Ficticia')).toContain('Commercial')
    expect(roles('Dina Fictive')).toContain('Direction')
    // Être administrateur n'est pas un rôle (R4).
    expect(roles('Sami Fictif')).not.toMatch(/achats|station|qualité|logistique|finance|commercial|direction/i)
  })

  it.each([
    ['Qualité', 'Karim Fictif'],
    ['Commercial', 'Lucia Ficticia'],
    ['Direction', 'Dina Fictive'],
  ])('R1 - le filtre « %s » ne garde que %s', (role, attendu) => {
    expect(noms()).toEqual(TOUS)
    filtrerParRole(role)
    expect(noms()).toEqual([attendu])
  })

  it('le filtre par rôle s’ajoute à la recherche ; « Tout afficher » l’enlève', async () => {
    filtrerParRole('Qualité')
    await remplir(/chercher/i, 'lucia')
    expect(noms()).toEqual([])
    await cliquer(/tout afficher/i)
    expect(noms()).toEqual(TOUS)
  })
})
