import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  actions,
  alerte,
  attendrePage,
  bouton,
  champs,
  cliquer,
  cliquerEtConfirmer,
  compte,
  fauxServeur,
  fermerPage,
  ID,
  LIEN,
  moi,
  ouvrir,
  REFUS,
  remplir,
  suivre,
} from './essais.ts'

afterEach(fermerPage)

const FICHE = `/utilisateurs/${ID}`
const ADMIN = moi({ administrateur: true, sensible: true })
const ENREGISTRER = /enregistrer/i
const CREER = /créer|inviter|ajouter|enregistrer/i
const EXPIRE = '2099-01-02T10:00:00.000Z'

const serveurAdmin = (regles: Parameters<typeof fauxServeur>[0] = {}) =>
  fauxServeur({
    'GET /moi': [200, ADMIN],
    'GET /utilisateurs': [
      200,
      [
        compte(),
        compte({
          id: '22222222-2222-4222-8222-222222222222',
          nom: 'Lucia Ficticia',
          email: 'lucia@erp-essai.test',
          actif: false,
          societes: ['VX'],
        }),
      ],
    ],
    [`GET ${FICHE}`]: [200, compte()],
    ...regles,
  })

/** Le lien peut être un texte, un lien ou un champ à copier. */
const lienAffiche = () =>
  waitFor(() => {
    const valeurs = [...document.querySelectorAll('input, textarea')].map(
      (e) => (e as HTMLInputElement).value,
    )
    expect([document.body.textContent, ...valeurs].join('\n')).toContain(LIEN)
  })

describe('R4 - accès aux écrans des comptes', () => {
  it('R4 - l’accueil ne montre « Utilisateurs » qu’aux administrateurs', async () => {
    serveurAdmin()
    await ouvrir('/')
    await suivre(/utilisateurs/i)
    await attendrePage('/utilisateurs')
    await fermerPage()

    fauxServeur({ 'GET /moi': [200, moi()] })
    await ouvrir('/')
    await screen.findAllByText(/Amina Fictive/)
    expect(actions(/utilisateurs/i)).toEqual([])
  })

  it.each(['/utilisateurs', FICHE])(
    'R4 - un non-administrateur qui tape %s ne voit aucun compte',
    async (chemin) => {
      fauxServeur({
        'GET /moi': [200, moi()],
        'GET /utilisateurs': [403, { message: 'x' }],
        [`GET ${FICHE}`]: [403, { message: 'x' }],
      })
      await ouvrir(chemin)
      await waitFor(() =>
        expect(document.body.textContent).toMatch(/administrateur|accès|Amina Fictive/i),
      )
      expect(document.body.textContent).not.toContain('Karim Fictif')
      expect(screen.queryByRole('button', { name: CREER })).toBeNull()
    },
  )

  it('R10 - session fermée entre-temps : retour à la connexion', async () => {
    const { regles } = serveurAdmin()
    await ouvrir('/')
    await screen.findAllByText(/Amina Fictive/)
    regles['GET /moi'] = REFUS
    regles['GET /utilisateurs'] = REFUS
    await suivre(/utilisateurs/i)
    await attendrePage('/connexion')
  })
})

describe('Liste et création', () => {
  it('liste les comptes et ouvre une fiche', async () => {
    serveurAdmin()
    await ouvrir('/utilisateurs')
    expect((await screen.findAllByText(/Karim Fictif/)).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/lucia@erp-essai\.test/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/désactivé|inactif/i).length).toBeGreaterThan(0)
    await suivre(/Karim Fictif/)
    await attendrePage(FICHE)
  })

  async function saisirCompte() {
    await ouvrir('/utilisateurs')
    await screen.findAllByText(/Karim Fictif/)
    // Le formulaire peut être déjà ouvert ou s'ouvrir par « Nouveau… ».
    if (screen.queryByLabelText(/e-?mail/i) === null) {
      await suivre(/nouve(au|l)|ajouter|créer|inviter/i)
    }
    await remplir(/e-?mail/i, 'nora@erp-essai.test')
    await remplir(/^nom/i, 'Nora Fictive')
  }

  const cocher = async (libelle: RegExp) => {
    const [caseACocher] = await champs(libelle)
    if (!caseACocher.checked) fireEvent.click(caseACocher)
  }

  it('R5 - crée un compte et montre le lien à transmettre', async () => {
    const { corpsDe } = serveurAdmin({
      'POST /utilisateurs': [
        201,
        {
          utilisateur: compte({ nom: 'Nora Fictive', email: 'nora@erp-essai.test' }),
          lienActivation: LIEN,
          expireLe: EXPIRE,
        },
      ],
    })
    await saisirCompte()
    await cocher(/Eden Bloom/)
    await cocher(/Veggie X/)
    await cocher(/sensible/i)
    await cliquer(CREER)
    await lienAffiche()

    const [corps] = corpsDe('POST /utilisateurs') as { societes: string[] }[]
    expect({ ...corps, societes: corps.societes.toSorted() }).toEqual({
      email: 'nora@erp-essai.test',
      nom: 'Nora Fictive',
      societes: ['EB', 'VX'],
      administrateur: false,
      sensible: true,
    })
  })

  it('un e-mail déjà pris est expliqué, la saisie reste', async () => {
    serveurAdmin({ 'POST /utilisateurs': [409, { message: 'x' }] })
    await saisirCompte()
    await cocher(/Eden Bloom/)
    await cliquer(CREER)
    expect(await alerte()).toMatch(/e-?mail/i)
    expect((await champs(/e-?mail/i))[0].value).toBe('nora@erp-essai.test')
  })

  it('R2 - sans société, rien n’est envoyé', async () => {
    const { corpsDe } = serveurAdmin()
    await saisirCompte()
    for (const libelle of [/Eden Bloom/, /Veggie X/]) {
      const [caseACocher] = await champs(libelle)
      if (caseACocher.checked) fireEvent.click(caseACocher)
    }
    await cliquer(CREER)
    expect(await alerte()).toMatch(/société/i)
    expect(corpsDe('POST /utilisateurs')).toEqual([])
  })
})

describe('Fiche', () => {
  it('ARC-02 - envoie la version avec la modification', async () => {
    const { corpsDe } = serveurAdmin({
      [`PATCH ${FICHE}`]: ({ nom }) => [200, compte({ nom, version: 4 })],
    })
    await ouvrir(FICHE)
    await waitFor(async () => expect((await champs(/^nom/i))[0].value).toBe('Karim Fictif'))
    await remplir(/^nom/i, 'Karim Bis')
    await cliquer(ENREGISTRER)
    await waitFor(() =>
      expect(corpsDe(`PATCH ${FICHE}`)).toEqual([
        expect.objectContaining({ version: 3, nom: 'Karim Bis' }),
      ]),
    )
  })

  it('ARC-02, R13 - un refus 409 est affiché', async () => {
    serveurAdmin({ [`PATCH ${FICHE}`]: [409, { message: 'x' }] })
    await ouvrir(FICHE)
    await remplir(/^nom/i, 'Karim Bis')
    await cliquer(ENREGISTRER)
    expect((await alerte()).length).toBeGreaterThan(10)
  })

  it('R5 - donne un nouveau lien', async () => {
    const { corpsDe } = serveurAdmin({
      [`POST ${FICHE}/lien`]: [200, { lienActivation: LIEN, expireLe: EXPIRE }],
    })
    await ouvrir(FICHE)
    await cliquerEtConfirmer(/lien/i, () => corpsDe(`POST ${FICHE}/lien`).length === 1)
    await lienAffiche()
  })

  it('R10 - réinitialise le code du téléphone', async () => {
    const { corpsDe } = serveurAdmin({
      [`GET ${FICHE}`]: [200, compte({ sensible: true, codeConfigure: true })],
      [`POST ${FICHE}/reinitialiser-code`]: [204],
    })
    await ouvrir(FICHE)
    await cliquerEtConfirmer(
      /réinitialiser/i,
      () => corpsDe(`POST ${FICHE}/reinitialiser-code`).length === 1,
    )
  })

  it('R10 - un compte se désactive, mais ne se supprime pas', async () => {
    const { corpsDe } = serveurAdmin({
      [`PATCH ${FICHE}`]: [200, compte({ actif: false, version: 4 })],
    })
    await ouvrir(FICHE)
    await bouton(/désactiver/i)
    expect(actions(/supprimer/i)).toEqual([])
    await cliquerEtConfirmer(/désactiver/i, () => corpsDe(`PATCH ${FICHE}`).length === 1)
    expect(corpsDe(`PATCH ${FICHE}`)).toEqual([
      expect.objectContaining({ version: 3, actif: false }),
    ])
    expect(await bouton(/réactiver/i)).toBeTruthy()
  })

  it('un compte inconnu est signalé', async () => {
    serveurAdmin({ [`GET ${FICHE}`]: [404, { message: 'x' }] })
    await ouvrir(FICHE)
    expect(await screen.findByText(/introuvable|n’existe pas/i)).toBeTruthy()
  })
})

describe('EBXV-18 - retour d’une fiche', () => {
  const noms = () => screen.queryAllByRole('link', { name: /Karim|Lucia/ }).map((l) => l.textContent)

  it.each([
    ['par le lien « Tous les comptes »', () => suivre(/tous les comptes/i)],
    ['par le bouton Précédent du navigateur', async () => window.history.back()],
  ])('la recherche et les filtres sont conservés, %s', async (_cas, revenir) => {
    const roles = [{ societe: 'EB', role: 'achats' }]
    serveurAdmin({
      'GET /utilisateurs': [
        200,
        [
          compte({ roles }),
          compte({ id: '22222222-2222-4222-8222-222222222222', nom: 'Karim Autre' }),
          compte({ id: '33333333-3333-4333-8333-333333333333', nom: 'Karim Ancien', roles, actif: false }),
          compte({ id: '44444444-4444-4444-8444-444444444444', nom: 'Lucia Ficticia', email: 'lucia@erp-essai.test', roles }),
        ],
      ],
    })
    await ouvrir('/utilisateurs')
    await cliquer(/^Actifs/)
    fireEvent.change(await screen.findByRole('combobox', { name: 'Filtrer par rôle' }), {
      target: { value: 'achats' },
    })
    await remplir(/chercher/i, 'karim')
    await waitFor(() => expect(noms()).toEqual(['Karim Fictif']))

    await suivre(/Karim Fictif/)
    await attendrePage(FICHE)
    await screen.findByRole('heading', { level: 1, name: 'Karim Fictif' })
    await revenir()
    await attendrePage('/utilisateurs')

    expect((await champs(/chercher/i))[0].value).toBe('karim')
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Filtrer par rôle' }).value).toBe('achats')
    expect((await bouton(/^Actifs/)).getAttribute('aria-pressed')).toBe('true')
    expect(noms()).toEqual(['Karim Fictif'])
  })
})
