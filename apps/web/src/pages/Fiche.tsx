import { ChevronLeft } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import { appeler, client, type Compte, INDISPONIBLE, type Lien as LienActivation, type Moi } from '../api.ts'
import type { chargerFiche } from '../chargements.ts'
import { Alerte, Bloc, Bouton, Etat, Lien, PageConnectee, PiedFormulaire, Section, Succes } from '../composants.tsx'
import { useEnvoi } from '../useEnvoi.ts'
import ChampsCompte, { AUCUNE_SOCIETE } from './ChampsCompte.tsx'
import LienATransmettre from './LienATransmettre.tsx'
import { lireCompte } from './lireCompte.ts'

export default function Fiche() {
  const { moi, compte } = useLoaderData<typeof chargerFiche>()
  if (compte) return <FicheCompte key={compte.id} moi={moi} initial={compte} />
  return (
    <PageConnectee moi={moi} titre="Compte" avant={moi.administrateur && <Retour />}>
      <p>
        {moi.administrateur
          ? 'Ce compte est introuvable.'
          : 'Cette page est réservée aux administrateurs.'}
      </p>
    </PageConnectee>
  )
}

function FicheCompte({ moi, initial }: { moi: Moi; initial: Compte }) {
  const naviguer = useNavigate()
  const [compte, setCompte] = useState(initial)
  const [lien, setLien] = useState<LienActivation>()
  const [succes, setSucces] = useState('')
  // La réponse s'affiche près du bouton utilisé, pas à l'autre bout de la fiche.
  const [dansLaFiche, setDansLaFiche] = useState(true)
  const { enCours, quoi, erreur, envoyer } = useEnvoi()
  const params = { path: { id: compte.id } }

  /** Ce que toutes les actions de la fiche ont en commun. */
  function refus(statut: number) {
    if (statut === 401) return naviguer('/connexion')
    if (statut === 403) return 'Cette action est réservée aux administrateurs.'
    if (statut === 404) return 'Ce compte n’existe plus.'
    if (statut === 400) return 'Saisie refusée. Vérifiez le nom, l’e-mail et les rôles.'
    return INDISPONIBLE
  }

  const agir = (nom: string, action: () => Promise<string | void>) => {
    if (enCours) return
    setSucces('')
    setDansLaFiche(nom === 'enregistrer')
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
      // Seulement ce qui change.
      const changes = Object.entries(saisie).filter(
        ([champ, valeur]) => comparable(valeur) !== comparable(compte[champ as keyof typeof saisie]),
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
    <PageConnectee
      moi={moi}
      titre={compte.nom}
      avant={<Retour />}
      sousTitre={<Etat ton={compte.actif ? 'bon' : 'neutre'}>{compte.actif ? 'Actif' : 'Désactivé'}</Etat>}
    >
      <Bloc>
        <form onSubmit={enregistrer} className="border-b border-bord">
          <ChampsCompte key={compte.version} compte={compte} />
          {/* Hors de la clé : le bouton garde le focus après l'enregistrement. */}
          <PiedFormulaire erreur={dansLaFiche && erreur}>
            <Bouton type="submit" enCours={quoi === 'enregistrer'} occupe={enCours}>
              Enregistrer
            </Bouton>
            <Succes>{dansLaFiche && succes}</Succes>
          </PiedFormulaire>
        </form>
        <Section titre="Accès au compte" aide="Désactiver le compte ferme aussitôt ses sessions.">
          <p>
            {compte.codeConfigure
              ? 'Le code du téléphone est configuré.'
              : 'Aucun code du téléphone n’est configuré.'}
          </p>
          <Alerte>{!dansLaFiche && erreur}</Alerte>
          {lien && <LienATransmettre key={lien.lienActivation} lien={lien} nom={compte.nom} />}
          <div className="flex flex-wrap gap-2.5">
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
            <Succes>{!dansLaFiche && succes}</Succes>
          </div>
        </Section>
      </Bloc>
    </PageConnectee>
  )
}

/** Deux listes égales donnent le même texte, quel que soit leur ordre. */
const comparable = (valeur: string | boolean | Compte['societes'] | Compte['roles']) =>
  Array.isArray(valeur)
    ? valeur.map((v) => (typeof v === 'string' ? v : `${v.societe} ${v.role}`)).toSorted().join()
    : String(valeur)

const Retour = () => (
  <Lien to="/utilisateurs" className="mb-1">
    <ChevronLeft aria-hidden size={18} className="-ml-1" />
    Tous les comptes
  </Lien>
)
