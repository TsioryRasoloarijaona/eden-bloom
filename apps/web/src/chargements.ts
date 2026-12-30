import { type LoaderFunctionArgs, redirect } from 'react-router'
import { appeler, client, type Compte, type Moi } from './api.ts'
import { suivreCompte } from './langue.ts'

// Lancés par le routeur avant chaque page : la session est relue à chaque fois.

/** La personne connectée ; sinon, renvoie à l'étape qui manque. */
async function exigerConnexion(): Promise<Moi> {
  const { statut, data } = await appeler(client.GET('/moi'))
  if (statut === 401) throw redirect('/connexion')
  if (!data) throw new Error('API indisponible')
  suivreCompte(data)
  if (data.etape === 'configurer-code') throw redirect('/code')
  return data
}

async function exigerSociete(): Promise<Moi> {
  const moi = await exigerConnexion()
  if (moi.societeActive === null) throw redirect('/societe')
  return moi
}

/** Sans personne connectée, la langue du compte précédent ne compte plus. */
export function chargerConnexion() {
  suivreCompte(null)
  return null
}

/** Pour toute page qui n'a besoin que de la personne : accueil, module en préparation. */
export async function chargerMoi() {
  return { moi: await exigerSociete() }
}

export async function chargerSociete() {
  const moi = await exigerConnexion()
  if (moi.societes.length < 2) throw redirect('/')
  return { moi }
}

/** comptes vaut null pour qui n'est pas administrateur. */
export async function chargerUtilisateurs(): Promise<{ moi: Moi; comptes: Compte[] | null }> {
  const moi = await exigerSociete()
  if (!moi.administrateur) return { moi, comptes: null }
  const { statut, data } = await appeler(client.GET('/utilisateurs'))
  if (statut === 401) throw redirect('/connexion')
  if (!data) throw new Error('API indisponible')
  return { moi, comptes: data }
}

/** compte vaut null s'il n'existe pas. */
export async function chargerFiche({
  params,
}: LoaderFunctionArgs): Promise<{ moi: Moi; compte: Compte | null }> {
  const moi = await exigerSociete()
  if (!moi.administrateur) return { moi, compte: null }
  const { statut, data } = await appeler(
    client.GET('/utilisateurs/{id}', { params: { path: { id: params.id! } } }),
  )
  if (statut === 401) throw redirect('/connexion')
  if (statut === 404 || statut === 400) return { moi, compte: null }
  if (!data) throw new Error('API indisponible')
  return { moi, compte: data }
}

/** Le code à configurer, ou null s'il faut seulement le donner. */
export async function chargerCode() {
  const { statut, data: moi } = await appeler(client.GET('/moi'))
  // 401 : la session attend le code, l'API ne dit rien d'autre.
  if (statut === 401) return { aConfigurer: null }
  if (!moi) throw new Error('API indisponible')
  suivreCompte(moi)
  if (moi.etape !== 'configurer-code') throw redirect('/')

  const preparation = await appeler(client.POST('/moi/code/preparer'))
  if (preparation.statut === 409) throw redirect('/')
  if (!preparation.data) throw new Error('API indisponible')
  const { secret, uri } = preparation.data
  const { default: QRCode } = await import('qrcode')
  const svg = await QRCode.toString(uri, { type: 'svg', margin: 2 })
  return { aConfigurer: { secret, uri, qr: `data:image/svg+xml,${encodeURIComponent(svg)}` } }
}
