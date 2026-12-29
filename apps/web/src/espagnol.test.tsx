import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  attendreStable,
  compte,
  DEUX_SOCIETES,
  fauxServeur,
  fermerPage,
  ID,
  langueAffichee,
  LIEN,
  moi,
  ouvrir,
  type Regles,
} from './essais.ts'

// EBXV-18, R5 et R7 : chaque écran est lu en français puis en espagnol. Un texte identique dans
// les deux langues, ou un mot français dans la version espagnole, est un texte oublié.

afterEach(fermerPage)

type Langue = 'fr' | 'es'
const FICHE = `/utilisateurs/${ID}`
const EXPIRE = '2099-01-02T10:00:00.000Z'
const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
const MENUS = ['dossiers', 'clients', 'commandes', 'achats', 'stocks', 'qualite', 'export', 'import', 'transport', 'finance', 'pilotage']
const ROLES = [
  ...['achats', 'station', 'logistique', 'finance'].map((role) => ({ societe: 'EB', role })),
  ...['commercial', 'direction'].map((role) => ({ societe: 'VX', role })),
  { societe: 'EB', role: 'direction' },
]

/** Jamais traduits (R7), et « E-mail », correct dans les deux langues. */
const NON_TRADUITS = [
  LIEN, SECRET, SECRET.match(/.{4}/g)!.join(' '), 'Amina Fictive', 'Karim Fictif', 'Lucía Ficticia', 'Eden Bloom', 'Veggie X', 'Français', 'Español',
  'Google Authenticator', 'nom@societe.com', 'E-mail', 'ERP', 'EB', 'VX', 'QR',
]
const FRANCAIS =
  /(?<!\p{L})(vous|votre|avec|pour|dans|cette|aucun|aucune|est|et|du|au|aux|chaque|depuis|toujours|compte|comptes|société)(?!\p{L})|[èêëàçùœâîûô]/iu

function sansDonnees(texte: string) {
  const reste = NON_TRADUITS.reduce((t, donnee) => t.replaceAll(donnee, ' '), texte)
  return reste.replace(/\S+@erp-essai\.test/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Tout ce qui se lit ou s'entend, titre d'onglet compris. */
function textes() {
  const lus = [document.title]
  const noeuds = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (noeuds.nextNode()) lus.push(noeuds.currentNode.textContent ?? '')
  for (const attribut of ['aria-label', 'title', 'placeholder', 'alt', 'data-titre']) {
    document.querySelectorAll(`[${attribut}]`).forEach((e) => lus.push(e.getAttribute(attribut)!))
  }
  return lus.map(sansDonnees)
}

/** Clique sur un bouton nommé en français ; en espagnol, sur celui de même rang. */
type Outils = { clic: (nom: RegExp) => Promise<void> }
type Ecran = {
  chemin: string
  /** Absent : personne n'est connecté. */
  moi?: object
  regles?: Regles
  agir?: (outils: Outils) => Promise<void>
}

const ADMIN = { administrateur: true, sensible: true, menus: MENUS }
const remplirTout = (motDePasse: string) =>
  document.querySelectorAll('input').forEach((champ) =>
    fireEvent.change(champ, { target: { value: champ.type === 'email' ? 'amina@erp-essai.test' : motDePasse } }),
  )
const soumettre = () => fireEvent.submit(document.querySelector('main form')!)
const envoyerSaisie = (saisie: string) => async () => {
  remplirTout(saisie)
  soumettre()
  await screen.findByRole('alert')
}

const ECRANS: Record<string, Ecran> = {
  'connexion, champs vides': { chemin: '/connexion', agir: ({ clic }) => clic(/^se connecter$/i) },
  'connexion refusée': { chemin: '/connexion', agir: envoyerSaisie('Saisie-fictive-1') },
  'connexion, trop d’essais': {
    chemin: '/connexion',
    regles: { 'POST /connexion': [429, { message: 'x' }] },
    agir: envoyerSaisie('Saisie-fictive-1'),
  },
  'connexion, serveur en panne': {
    chemin: '/connexion',
    regles: { 'POST /connexion': [500, { message: 'x' }] },
    agir: envoyerSaisie('Saisie-fictive-1'),
  },
  'activation sans jeton': { chemin: '/activation' },
  'activation, mot de passe court': { chemin: '/activation#jeton=j', agir: envoyerSaisie('court') },
  'activation, lien expiré': {
    chemin: '/activation#jeton=j',
    regles: { 'POST /activation': [400, { message: 'x' }] },
    agir: envoyerSaisie('Saisie-fictive-1'),
  },
  'code refusé': { chemin: '/code', agir: envoyerSaisie('999999') },
  'code de secours': { chemin: '/code', agir: ({ clic }) => clic(/code de secours/i) },
  'configuration du code': {
    chemin: '/code',
    moi: { etape: 'configurer-code' },
    regles: {
      'POST /moi/code/preparer': [200, { secret: SECRET, uri: `otpauth://totp/ERP:a?secret=${SECRET}` }],
      'POST /moi/code/confirmer': [400, { message: 'x' }],
    },
    agir: envoyerSaisie('999999'),
  },
  'codes de secours donnés': {
    chemin: '/code',
    moi: { etape: 'configurer-code' },
    regles: {
      'POST /moi/code/preparer': [200, { secret: SECRET, uri: `otpauth://totp/ERP:a?secret=${SECRET}` }],
      'POST /moi/code/confirmer': [200, { codesSecours: ['11111-22222'] }],
    },
    agir: async () => {
      remplirTout('123456')
      soumettre()
      await screen.findByText('11111-22222')
    },
  },
  'choix de la société refusé': {
    chemin: '/societe',
    moi: { societes: DEUX_SOCIETES },
    regles: { 'PUT /moi/societe': [403, { message: 'x' }] },
    agir: ({ clic }) => clic(/Veggie X/),
  },
  'accueil sans rôle': { chemin: '/', moi: {} },
  'accueil de l’administrateur, tous les menus': {
    chemin: '/',
    moi: { ...ADMIN, societes: DEUX_SOCIETES },
  },
  'accueil, système en panne': {
    chemin: '/',
    moi: ADMIN,
    regles: { 'GET /health': [503, { statut: 'indisponible' }] },
  },
  'page en préparation': { chemin: '/finance', moi: { menus: MENUS } },
  'page hors de ses accès': { chemin: '/pilotage', moi: { menus: ['dossiers'] } },
  'service indisponible': { chemin: '/', regles: { 'GET /moi': [500, { message: 'x' }] } },
  'liste des utilisateurs': { chemin: '/utilisateurs', moi: ADMIN },
  'liste sans résultat': {
    chemin: '/utilisateurs',
    moi: ADMIN,
    regles: { 'GET /utilisateurs': [200, []] },
  },
  'nouveau compte, e-mail déjà pris': {
    chemin: '/utilisateurs',
    moi: ADMIN,
    regles: { 'POST /utilisateurs': [409, { message: 'x' }] },
    agir: async ({ clic }) => {
      await clic(/nouveau compte/i)
      await waitFor(() => expect(document.querySelector('input[type="email"]')).toBeTruthy())
      document.querySelectorAll<HTMLElement>('main input[type="checkbox"]').forEach((c) => {
        if (/^(Eden Bloom|Veggie X)$/.test(c.closest('label')?.textContent?.trim() ?? '')) c.click()
      })
      fireEvent.submit(document.querySelector('input[type="email"]')!.closest('form')!)
      await screen.findByRole('alert')
    },
  },
  'fiche introuvable': { chemin: FICHE, moi: ADMIN, regles: { [`GET ${FICHE}`]: [404, { message: 'x' }] } },
  'fiche, enregistrement refusé': {
    chemin: FICHE,
    moi: ADMIN,
    regles: { [`PATCH ${FICHE}`]: [409, { message: 'x' }] },
    agir: async ({ clic }) => {
      fireEvent.change(document.querySelector('main input[type="email"]')!, {
        target: { value: 'bis@erp-essai.test' },
      })
      await clic(/^enregistrer$/i)
      await screen.findByRole('alert')
    },
  },
  'fiche, nouveau lien': {
    chemin: FICHE,
    moi: ADMIN,
    regles: { [`POST ${FICHE}/lien`]: [200, { lienActivation: LIEN, expireLe: EXPIRE }] },
    agir: async ({ clic }) => {
      await clic(/nouveau lien/i)
      await screen.findByDisplayValue(LIEN)
    },
  },
  'fiche, code réinitialisé': {
    chemin: FICHE,
    moi: ADMIN,
    regles: { [`POST ${FICHE}/reinitialiser-code`]: [204] },
    agir: ({ clic }) => clic(/réinitialiser/i),
  },
  'fiche, compte désactivé': {
    chemin: FICHE,
    moi: ADMIN,
    regles: { [`PATCH ${FICHE}`]: [200, compte({ actif: false, version: 4 })] },
    agir: ({ clic }) => clic(/^désactiver/i),
  },
}

const rangs: number[] = []

async function lireEcran(ecran: Ecran, langue: Langue) {
  localStorage.setItem('langue', langue)
  const complet = compte({ societes: ['EB', 'VX'], roles: ROLES, sensible: true, codeConfigure: true })
  fauxServeur({
    ...(ecran.moi && { 'GET /moi': [200, moi({ ...ecran.moi, langue })] }),
    'GET /utilisateurs': [
      200,
      [
        complet,
        compte({ id: '22222222-2222-4222-8222-222222222222', nom: 'Lucía Ficticia', actif: false, administrateur: true }),
        compte({ id: '33333333-3333-4333-8333-333333333333', sensible: true }),
      ],
    ],
    [`GET ${FICHE}`]: [200, complet],
    ...ecran.regles,
  })
  const questions: string[] = []
  vi.stubGlobal('confirm', (question: string) => {
    questions.push(sansDonnees(question))
    return true
  })
  if (langue === 'fr') rangs.length = 0
  let numero = 0
  const clic = async (nom: RegExp) => {
    const boutons = [...document.querySelectorAll('button')].filter((b) => !/Français|Español/.test(b.textContent ?? ''))
    if (langue === 'fr') rangs.push(boutons.findIndex((b) => nom.test(b.textContent?.trim() ?? '')))
    const cible = boutons[rangs[numero++]]
    expect(cible, `bouton ${nom}`).toBeTruthy()
    fireEvent.click(cible)
    await attendreStable()
  }
  await ouvrir(ecran.chemin)
  await attendreStable()
  await ecran.agir?.({ clic })
  await attendreStable()
  const lus = [...textes(), ...questions]
  const lang = langueAffichee()
  const brut = document.body.textContent ?? ''
  await fermerPage()
  return { lus, lang, brut }
}

/** « de », « no » : trop courts pour accuser. */
const parlant = (texte: string) => (texte.match(/\p{L}/gu) ?? []).length > 3

describe('R5 - aucun texte français ne reste en espagnol', () => {
  it.each(Object.keys(ECRANS))('R5 - %s', async (nom) => {
    const fr = await lireEcran(ECRANS[nom], 'fr')
    const es = await lireEcran(ECRANS[nom], 'es')
    expect(fr.lang).toBe('fr')
    const francais = new Set(fr.lus)
    expect(francais.size).toBeGreaterThan(2)
    expect([...new Set(es.lus.filter((t) => parlant(t) && (francais.has(t) || FRANCAIS.test(t))))]).toEqual([])
    expect(es.lang).toBe('es')
  })
})

describe('R5, R7 - dates et données', () => {
  it('R5 - la date limite du lien suit la langue', async () => {
    const ecran = ECRANS['fiche, nouveau lien']
    expect((await lireEcran(ecran, 'fr')).brut).toMatch(/2 janvier 2099/)
    const es = (await lireEcran(ecran, 'es')).brut
    expect(es).toMatch(/2 de enero de 2099/)
    expect(es).not.toMatch(/janvier/)
  })

  it('R7 - noms de société, noms de personne et codes ne sont pas traduits', async () => {
    const { brut, lang } = await lireEcran(ECRANS['liste des utilisateurs'], 'es')
    expect(lang).toBe('es')
    for (const donnee of ['Eden Bloom', 'Veggie X', 'Karim Fictif', 'Lucía Ficticia', 'karim@erp-essai.test', 'EB']) {
      expect(brut).toContain(donnee)
    }
  })
})
