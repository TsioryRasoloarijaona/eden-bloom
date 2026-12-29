import { creerClient, type paths } from '@eden-bloom/client'

export const client = creerClient(import.meta.env.VITE_API_URL || 'http://localhost:3100')

export type Moi = paths['/moi']['get']['responses'][200]['content']['application/json']
export type Compte = paths['/utilisateurs/{id}']['get']['responses'][200]['content']['application/json']
export type Lien = paths['/utilisateurs/{id}/lien']['post']['responses'][200]['content']['application/json']
export type CodeSociete = Compte['societes'][number]

/** Fixées par la migration : on ne peut ni en créer ni en supprimer (R1). */
export const SOCIETES: Record<CodeSociete, string> = { EB: 'Eden Bloom', VX: 'Veggie X' }
export const PAYS: Record<CodeSociete, string> = { EB: 'Maroc', VX: 'Espagne' }

export const INDISPONIBLE = 'Service indisponible. Réessayez dans un instant.'
export const TROP_D_ESSAIS = 'Trop d’essais. Attendez 15 minutes avant de recommencer.'

/** Le statut et les données ; statut 0 si l'API est injoignable. */
export async function appeler<T>(
  requete: Promise<{ data?: T; response: Response }>,
): Promise<{ statut: number; data?: T }> {
  try {
    const { data, response } = await requete
    return { statut: response.status, data }
  } catch {
    return { statut: 0 }
  }
}
