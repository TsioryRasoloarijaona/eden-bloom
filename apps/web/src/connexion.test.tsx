import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  alerte,
  API,
  attendrePage,
  bouton,
  cliquer,
  DEUX_SOCIETES,
  fauxServeur,
  fermerPage,
  moi,
  ouvrir,
  page,
  REFUS,
  remplir,
  suivre,
} from './essais.ts'

afterEach(fermerPage)

const MOT_DE_PASSE = 'Mot-de-passe-fictif-1'
const SE_CONNECTER = /se connecter|connexion/i

/** Serveur où la session s'ouvre après une connexion réussie. */
function serveur(etape: string, champsMoi: object = {}) {
  let session: string | undefined
  return fauxServeur({
    'POST /connexion': () => {
      session = etape
      return [200, { etape }]
    },
    'POST /connexion/code': ({ code }) => {
      if (code !== '123456' && code !== 'ABCDE-FGHJK') return REFUS
      session = 'connecte'
      return [200, { etape: 'connecte' }]
    },
    'GET /moi': () =>
      session === undefined || session === 'code'
        ? REFUS
        : [200, moi({ etape: session, ...champsMoi })],
    'POST /deconnexion': () => {
      session = undefined
      return [204]
    },
  })
}

async function seConnecter() {
  await remplir(/e-?mail/i, 'amina@erp-essai.test')
  await remplir(/mot de passe/i, MOT_DE_PASSE)
  await cliquer(SE_CONNECTER)
}

describe('Écran Connexion', () => {
  it('R3 - sans session, l’accueil renvoie à la connexion', async () => {
    serveur('connecte')
    await ouvrir('/')
    await attendrePage('/connexion')
    expect(await bouton(SE_CONNECTER)).toBeTruthy()
  })

  it('connecte et ouvre l’accueil avec le nom et la société', async () => {
    const { corpsDe, appels } = serveur('connecte')
    await ouvrir('/connexion')
    await seConnecter()
    await attendrePage('/')
    expect((await screen.findAllByText(/Amina Fictive/)).length).toBeGreaterThan(0)
    expect((await screen.findAllByText(/Eden Bloom/)).length).toBeGreaterThan(0)
    expect(corpsDe('POST /connexion')).toEqual([
      { email: 'amina@erp-essai.test', motDePasse: MOT_DE_PASSE },
    ])
    // Sans « include », le navigateur n'envoie pas le cookie de session.
    for (const { url, cookies } of appels.filter((a) => a.route !== 'GET /health')) {
      expect(url.startsWith(API)).toBe(true)
      expect(cookies).toBe('include')
    }
  })

  it('le mot de passe est masqué', async () => {
    serveur('connecte')
    await ouvrir('/connexion')
    const [champ] = await screen.findAllByLabelText(/mot de passe/i)
    expect(champ.getAttribute('type')).toBe('password')
  })

  it.each([
    ['R9 - identifiants refusés', REFUS, /incorrect|invalide|refus/i],
    ['R9 - trop d’essais : attendre', [429, { message: 'x' }] as [number, object], /minutes|patient|attend|plus tard/i],
    ['serveur en panne', [500, { message: 'détail technique fictif' }] as [number, object], /indisponible|réessay|erreur/i],
  ])('%s', async (_cas, reponse, message) => {
    const { regles } = serveur('connecte')
    regles['POST /connexion'] = reponse
    await ouvrir('/connexion')
    await seConnecter()
    const texte = await alerte()
    expect(texte).toMatch(message)
    expect(texte).not.toContain('technique')
    expect(page()).toBe('/connexion')
  })
})

describe('Écran Code à 6 chiffres', () => {
  it.each(['123456', 'ABCDE-FGHJK'])('R7, R8 - accepte le code %s', async (code) => {
    const { corpsDe } = serveur('code')
    await ouvrir('/connexion')
    await seConnecter()
    await attendrePage('/code')
    await remplir(/code/i, code)
    await cliquer(/valider|vérifier|continuer|connecter/i)
    await attendrePage('/')
    expect(corpsDe('POST /connexion/code')).toEqual([{ code }])
  })

  it('R7 - un mauvais code affiche une erreur et laisse réessayer', async () => {
    serveur('code')
    await ouvrir('/connexion')
    await seConnecter()
    await attendrePage('/code')
    await remplir(/code/i, '999999')
    await cliquer(/valider|vérifier|continuer|connecter/i)
    expect(await alerte()).toMatch(/code/i)
    expect(page()).toBe('/code')
    await remplir(/code/i, '123456')
    await cliquer(/valider|vérifier|continuer|connecter/i)
    await attendrePage('/')
  })
})

describe('Écran Configuration du code', () => {
  const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
  const codesSecours = Array.from({ length: 10 }, (_, i) => `SECRS-FCTF${i}`)

  function serveurSansCode() {
    const faux = serveur('configurer-code')
    faux.regles['POST /moi/code/preparer'] = [
      200,
      { secret: SECRET, uri: `otpauth://totp/ERP:amina?secret=${SECRET}&issuer=ERP` },
    ]
    faux.regles['POST /moi/code/confirmer'] = ({ code }) => {
      if (code !== '123456') return [400, { message: 'x' }]
      faux.regles['GET /moi'] = [200, moi({ sensible: true })]
      return [200, { codesSecours }]
    }
    return faux
  }

  it('R7, R8 - QR, code, dix codes de secours, puis accueil', async () => {
    const { corpsDe } = serveurSansCode()
    await ouvrir('/connexion')
    await seConnecter()
    expect(await screen.findByRole('img', { name: /qr/i })).toBeTruthy()
    // Pour qui ne peut pas scanner ; les espaces sont permis.
    await waitFor(() =>
      expect(document.body.textContent!.replace(/\s/g, '')).toContain(SECRET),
    )
    await remplir(/code/i, '123456')
    await cliquer(/valider|vérifier|confirmer|activer/i)

    for (const code of codesSecours) expect(await screen.findByText(code)).toBeTruthy()
    expect(corpsDe('POST /moi/code/confirmer')).toEqual([{ code: '123456' }])
    await suivre(/continuer|terminer|noté|enregistré|accueil/i)
    await attendrePage('/')
    expect(screen.queryByText(codesSecours[0])).toBeNull()
  })

  it('R7 - un mauvais code affiche une erreur, sans codes de secours', async () => {
    serveurSansCode()
    await ouvrir('/connexion')
    await seConnecter()
    await screen.findByRole('img', { name: /qr/i })
    await remplir(/code/i, '999999')
    await cliquer(/valider|vérifier|confirmer|activer/i)
    expect(await alerte()).toMatch(/code/i)
    expect(screen.queryByText(codesSecours[0])).toBeNull()
  })

  it('R7 - tant que rien n’est configuré, les autres pages y ramènent', async () => {
    const faux = serveurSansCode()
    faux.regles['GET /moi'] = [
      200,
      moi({ etape: 'configurer-code', administrateur: true, sensible: true }),
    ]
    faux.regles['GET /utilisateurs'] = [403, { message: 'x' }]
    await ouvrir('/utilisateurs')
    expect(await screen.findByRole('img', { name: /qr/i })).toBeTruthy()
  })
})

describe('Écran Activation', () => {
  const ACTIVER = /activer|enregistrer|valider|choisir|définir/i

  it('R5 - lit le jeton après #, envoie le mot de passe, puis propose la connexion', async () => {
    const { corpsDe, appels } = fauxServeur({ 'POST /activation': [204] })
    await ouvrir('/activation#jeton=jeton-fictif')
    await remplir(/mot de passe/i, MOT_DE_PASSE)
    await cliquer(ACTIVER)
    await waitFor(() =>
      expect(corpsDe('POST /activation')).toEqual([
        { jeton: 'jeton-fictif', motDePasse: MOT_DE_PASSE },
      ]),
    )
    for (const { url } of appels) expect(url).not.toContain('jeton-fictif')
    if (page() !== '/connexion') await suivre(SE_CONNECTER)
    await attendrePage('/connexion')
  })

  it('R6 - moins de 12 caractères : message, sans appeler l’API', async () => {
    const { corpsDe } = fauxServeur({ 'POST /activation': [204] })
    await ouvrir('/activation#jeton=jeton-fictif')
    await remplir(/mot de passe/i, 'Onze-carac1')
    await cliquer(ACTIVER)
    expect(await alerte()).toMatch(/12/)
    expect(corpsDe('POST /activation')).toEqual([])
  })

  it('R5 - lien expiré ou déjà utilisé : dit de demander un nouveau lien', async () => {
    fauxServeur({ 'POST /activation': [400, { message: 'x' }] })
    await ouvrir('/activation#jeton=jeton-fictif')
    await remplir(/mot de passe/i, MOT_DE_PASSE)
    await cliquer(ACTIVER)
    expect(await alerte()).toMatch(/lien/i)
  })

  it('R5 - une adresse sans jeton est signalée', async () => {
    fauxServeur({})
    await ouvrir('/activation')
    expect(await alerte()).toMatch(/lien/i)
  })
})

describe('Écran Société', () => {
  function deuxSocietes(societeActive: string | null) {
    const faux = serveur('connecte', { societes: DEUX_SOCIETES, societeActive })
    faux.regles['GET /moi'] = [200, moi({ societes: DEUX_SOCIETES, societeActive })]
    faux.regles['PUT /moi/societe'] = ({ code }) => {
      const etat = moi({ societes: DEUX_SOCIETES, societeActive: code })
      faux.regles['GET /moi'] = [200, etat]
      return [200, etat]
    }
    return faux
  }

  it('R12 - deux sociétés et aucun choix : la page demande laquelle', async () => {
    const { corpsDe } = deuxSocietes(null)
    await ouvrir('/')
    await attendrePage('/societe')
    expect(await bouton(/Eden Bloom/)).toBeTruthy()
    await cliquer(/Veggie X/)
    await attendrePage('/')
    expect(corpsDe('PUT /moi/societe')).toEqual([{ code: 'VX' }])
    expect((await screen.findAllByText(/Veggie X/)).length).toBeGreaterThan(0)
  })

  it('R12 - on peut changer de société depuis l’accueil', async () => {
    const { corpsDe } = deuxSocietes('EB')
    await ouvrir('/')
    await suivre(/changer/i)
    await attendrePage('/societe')
    await cliquer(/Veggie X/)
    await attendrePage('/')
    expect(corpsDe('PUT /moi/societe')).toEqual([{ code: 'VX' }])
  })

  it('R12 - un refus du serveur est affiché', async () => {
    const { regles } = deuxSocietes(null)
    regles['PUT /moi/societe'] = [403, { message: 'x' }]
    await ouvrir('/societe')
    await cliquer(/Veggie X/)
    expect(await alerte()).toMatch(/société/i)
    expect(page()).toBe('/societe')
  })
})

describe('Accueil', () => {
  it('se déconnecter ramène à la connexion', async () => {
    const { corpsDe } = serveur('connecte')
    await ouvrir('/connexion')
    await seConnecter()
    await attendrePage('/')
    await cliquer(/déconne/i)
    await attendrePage('/connexion')
    expect(corpsDe('POST /deconnexion')).toHaveLength(1)
  })

  it('une seule société : aucun « changer de société »', async () => {
    fauxServeur({ 'GET /moi': [200, moi()] })
    await ouvrir('/')
    await screen.findAllByText(/Amina Fictive/)
    expect(screen.queryByRole('link', { name: /changer/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /changer/i })).toBeNull()
  })
})
