import { type FormEvent, useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import { appeler, client, type Compte, INDISPONIBLE, type Lien as LienActivation, type Moi } from '../api.ts'
import type { chargerFiche } from '../chargements.ts'
import { Alerte, Bouton, Lien, PageConnectee } from '../composants.tsx'
import { useEnvoi } from '../useEnvoi.ts'
import ChampsCompte, { AUCUNE_SOCIETE } from './ChampsCompte.tsx'
import LienATransmettre from './LienATransmettre.tsx'
import { lireCompte } from './lireCompte.ts'

export default function Fiche() {
  const { moi, compte } = useLoaderData<typeof chargerFiche>()
  if (compte) return <FicheCompte key={compte.id} moi={moi} initial={compte} />
  return (
    <PageConnectee moi={moi} titre="Compte">
      {moi.administrateur ? (
        <>
          <p>Ce compte est introuvable.</p>
          <Lien to="/utilisateurs">Voir la liste</Lien>
        </>
      ) : (
        <p>Cette page est réservée aux administrateurs.</p>
      )}
    </PageConnectee>
  )
}

function FicheCompte({ moi, initial }: { moi: Moi; initial: Compte }) {
  const naviguer = useNavigate()
  const [compte, setCompte] = useState(initial)
  const [lien, setLien] = useState<LienActivation>()
  const [succes, setSucces] = useState('')
  const { enCours, quoi, erreur, envoyer } = useEnvoi()
  const params = { path: { id: compte.id } }

  /** Ce que toutes les actions de la fiche ont en commun. */
  function refus(statut: number) {
    if (statut === 401) return naviguer('/connexion')
    if (statut === 403) return 'Cette action est réservée aux administrateurs.'
    if (statut === 404) return 'Ce compte n’existe plus.'
    if (statut === 400) return 'Saisie refusée. Vérifiez le nom et l’e-mail.'
    return INDISPONIBLE
  }

  const agir = (nom: string, action: () => Promise<string | void>) => {
    setSucces('')
    return envoyer(action, nom)
  }

  async function modifier(champs: Partial<Omit<Compte, 'id' | 'version' | 'codeConfigure'>>) {
    const { statut, data } = await appeler(
      client.PATCH('/utilisateurs/{id}', { params, body: { version: compte.version, ...champs } }),
    )
    if (data) {
      setCompte(data)
      if (!data.actif) setLien(undefined) // la désactivation l'annule
      return setSucces('Modification enregistrée.')
    }
    if (statut !== 409) return refus(statut)
    if (champs.actif === false) {
      return 'Refusé : c’est le dernier administrateur actif, ou la fiche a changé entre-temps. Rechargez la page.'
    }
    return 'Refusé : la fiche a changé entre-temps, l’e-mail est déjà pris, ou il ne resterait aucun administrateur actif. Rechargez la page.'
  }

  function enregistrer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const saisie = lireCompte(evenement.currentTarget)
    void agir('enregistrer', async () => {
      if (saisie.societes.length === 0) return AUCUNE_SOCIETE
      // Seulement ce qui change ; les sociétés sont toujours dans le même ordre.
      const changes = Object.entries(saisie).filter(
        ([champ, valeur]) => String(valeur) !== String(compte[champ as keyof typeof saisie]),
      )
      if (changes.length === 0) return setSucces('Rien à enregistrer.')
      return modifier(Object.fromEntries(changes))
    })
  }

  function changerActivite() {
    const question = `Désactiver le compte de ${compte.nom} ? Ses sessions se ferment aussitôt.`
    if (compte.actif && !window.confirm(question)) return
    void agir('activite', () => modifier({ actif: !compte.actif }))
  }

  function creerLien() {
    const question = `Créer un nouveau lien pour ${compte.nom} ? Le lien précédent ne marchera plus.`
    if (!window.confirm(question)) return
    void agir('lien', async () => {
      const { statut, data } = await appeler(client.POST('/utilisateurs/{id}/lien', { params }))
      if (data) return setLien(data)
      return statut === 409 ? 'Ce compte est désactivé. Rechargez la page.' : refus(statut)
    })
  }

  function reinitialiserCode() {
    const question = `Réinitialiser le code de ${compte.nom} ? Ses sessions se ferment aussitôt.`
    if (!window.confirm(question)) return
    void agir('code', async () => {
      const { statut } = await appeler(
        client.POST('/utilisateurs/{id}/reinitialiser-code', { params }),
      )
      if (statut !== 204) return refus(statut)
      setCompte({ ...compte, codeConfigure: false })
      setSucces('Code réinitialisé.')
    })
  }

  return (
    <PageConnectee moi={moi} titre={compte.nom}>
      {!compte.actif && <p className="font-medium text-red-800">Ce compte est désactivé.</p>}
      <form onSubmit={enregistrer} className="max-w-md space-y-5">
        <ChampsCompte key={compte.version} compte={compte} />
        <Bouton type="submit" enCours={quoi === 'enregistrer'} occupe={enCours}>
          Enregistrer
        </Bouton>
      </form>
      <Alerte>{erreur}</Alerte>
      <p role="status">{succes}</p>
      {lien && <LienATransmettre key={lien.lienActivation} lien={lien} nom={compte.nom} />}
      <section className="space-y-4 border-t border-stone-300 pt-6">
        <h2 className="text-lg font-semibold">Accès</h2>
        <p>
          {compte.codeConfigure
            ? 'Le code du téléphone est configuré.'
            : 'Aucun code du téléphone n’est configuré.'}
        </p>
        <div className="flex flex-wrap gap-3">
          {compte.actif && (
            <Bouton genre="secondaire" enCours={quoi === 'lien'} occupe={enCours} onClick={creerLien}>
              Créer un nouveau lien
            </Bouton>
          )}
          {compte.codeConfigure && (
            <Bouton genre="secondaire" enCours={quoi === 'code'} occupe={enCours} onClick={reinitialiserCode}>
              Réinitialiser le code
            </Bouton>
          )}
          <Bouton
            genre={compte.actif ? 'danger' : 'secondaire'}
            enCours={quoi === 'activite'}
            occupe={enCours}
            onClick={changerActivite}
          >
            {compte.actif ? 'Désactiver le compte' : 'Réactiver le compte'}
          </Bouton>
        </div>
      </section>
    </PageConnectee>
  )
}
