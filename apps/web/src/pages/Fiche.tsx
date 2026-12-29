import { ChevronLeft } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import { appeler, client, type Compte, type Lien as LienActivation, type Moi } from '../api.ts'
import { PageConnectee, PageInterdite } from '../cadre.tsx'
import type { chargerFiche } from '../chargements.ts'
import { Alerte, Bloc, Bouton, Etat, Lien, PiedFormulaire, Section, Succes } from '../composants.tsx'
import { useTextes } from '../langue.ts'
import type { CleErreur, Textes } from '../textes/fr.ts'
import { useEnvoi } from '../useEnvoi.ts'
import ChampsCompte from './ChampsCompte.tsx'
import LienATransmettre from './LienATransmettre.tsx'
import { lireCompte } from './lireCompte.ts'

export default function Fiche() {
  const { moi, compte } = useLoaderData<typeof chargerFiche>()
  const { compte: t } = useTextes()
  if (compte) return <FicheCompte key={compte.id} moi={moi} initial={compte} />
  if (!moi.administrateur) return <PageInterdite moi={moi} />
  return (
    <PageConnectee moi={moi} titre={t.titre} avant={<Retour />}>
      <p>{t.introuvable}</p>
    </PageConnectee>
  )
}

function FicheCompte({ moi, initial }: { moi: Moi; initial: Compte }) {
  const naviguer = useNavigate()
  const { commun, compte: t, succes: tSucces } = useTextes()
  const [compte, setCompte] = useState(initial)
  const [lien, setLien] = useState<LienActivation>()
  const [succes, setSucces] = useState<keyof Textes['succes']>()
  // La réponse s'affiche près du bouton utilisé, pas à l'autre bout de la fiche.
  const [dansLaFiche, setDansLaFiche] = useState(true)
  const { enCours, quoi, erreur, envoyer } = useEnvoi()
  const params = { path: { id: compte.id } }

  /** Ce que toutes les actions de la fiche ont en commun. */
  function refus(statut: number) {
    if (statut === 401) return naviguer('/connexion')
    if (statut === 403) return 'reserveAdministrateurs'
    if (statut === 404) return 'compteDisparu'
    if (statut === 400) return 'saisieRefusee'
    return 'indisponible'
  }

  const agir = (nom: string, action: () => Promise<CleErreur | void>) => {
    if (enCours) return
    setSucces(undefined)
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
      return setSucces('modifie')
    }
    if (statut !== 409) return refus(statut)
    return champs.actif === false ? 'desactivationRefusee' : 'modificationRefusee'
  }

  function enregistrer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const saisie = lireCompte(evenement.currentTarget)
    void agir('enregistrer', async () => {
      if (saisie.societes.length === 0) return 'aucuneSociete'
      // Seulement ce qui change.
      const changes = Object.entries(saisie).filter(
        ([champ, valeur]) => comparable(valeur) !== comparable(compte[champ as keyof typeof saisie]),
      )
      if (changes.length === 0) return setSucces('rien')
      return modifier(Object.fromEntries(changes))
    })
  }

  function changerActivite() {
    if (compte.actif && !window.confirm(t.confirmerDesactivation(compte.nom))) return
    void agir('activite', () => modifier({ actif: !compte.actif }))
  }

  function creerLien() {
    if (!window.confirm(t.confirmerLien(compte.nom))) return
    void agir('lien', async () => {
      const { statut, data } = await appeler(client.POST('/utilisateurs/{id}/lien', { params }))
      if (data) return setLien(data)
      return statut === 409 ? 'compteDesactive' : refus(statut)
    })
  }

  function reinitialiserCode() {
    if (!window.confirm(t.confirmerCode(compte.nom))) return
    void agir('code', async () => {
      const { statut } = await appeler(
        client.POST('/utilisateurs/{id}/reinitialiser-code', { params }),
      )
      if (statut !== 204) return refus(statut)
      setCompte({ ...compte, codeConfigure: false })
      setSucces('code')
    })
  }

  return (
    <PageConnectee
      moi={moi}
      titre={compte.nom}
      avant={<Retour />}
      sousTitre={<Etat ton={compte.actif ? 'bon' : 'neutre'}>{compte.actif ? commun.actif : commun.desactive}</Etat>}
    >
      <Bloc>
        <form onSubmit={enregistrer} className="border-b border-bord">
          <ChampsCompte key={compte.version} compte={compte} />
          {/* Hors de la clé : le bouton garde le focus après l'enregistrement. */}
          <PiedFormulaire erreur={dansLaFiche && erreur}>
            <Bouton type="submit" enCours={quoi === 'enregistrer'} occupe={enCours}>
              {commun.enregistrer}
            </Bouton>
            <Succes>{dansLaFiche && succes && tSucces[succes]}</Succes>
          </PiedFormulaire>
        </form>
        <Section titre={t.acces} aide={t.accesAide}>
          <p>{compte.codeConfigure ? t.codeConfigure : t.codeAbsent}</p>
          <Alerte>{!dansLaFiche && erreur}</Alerte>
          {lien && <LienATransmettre key={lien.lienActivation} lien={lien} nom={compte.nom} />}
          <div className="flex flex-wrap gap-2.5">
            {compte.actif && (
              <Bouton genre="secondaire" enCours={quoi === 'lien'} occupe={enCours} onClick={creerLien}>
                {t.creerLien}
              </Bouton>
            )}
            {compte.codeConfigure && (
              <Bouton genre="secondaire" enCours={quoi === 'code'} occupe={enCours} onClick={reinitialiserCode}>
                {t.reinitialiser}
              </Bouton>
            )}
            <Bouton
              genre={compte.actif ? 'danger' : 'secondaire'}
              enCours={quoi === 'activite'}
              occupe={enCours}
              onClick={changerActivite}
            >
              {compte.actif ? t.desactiver : t.reactiver}
            </Bouton>
            <Succes>{!dansLaFiche && succes && tSucces[succes]}</Succes>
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

/** state : la liste reprend sa recherche et ses filtres. */
function Retour() {
  const { compte: t } = useTextes()
  return (
    <Lien to="/utilisateurs" state="retour" className="mb-1">
      <ChevronLeft aria-hidden size={18} className="-ml-1" />
      {t.tous}
    </Lien>
  )
}
