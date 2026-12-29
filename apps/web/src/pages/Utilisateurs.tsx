import { Plus, Search } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { appeler, client, type Compte, INDISPONIBLE, type Lien as LienActivation, SOCIETES } from '../api.ts'
import type { chargerUtilisateurs } from '../chargements.ts'
import { Bloc, Bouton, Etat, FOCUS, Lien, PageConnectee, PiedFormulaire } from '../composants.tsx'
import { useEnvoi } from '../useEnvoi.ts'
import ChampsCompte, { AUCUNE_SOCIETE } from './ChampsCompte.tsx'
import LienATransmettre from './LienATransmettre.tsx'
import { lireCompte } from './lireCompte.ts'

export default function Utilisateurs() {
  const { moi, comptes } = useLoaderData<typeof chargerUtilisateurs>()
  const { revalidate } = useRevalidator()
  const [creation, setCreation] = useState(false)
  const nouveau = useRef<HTMLButtonElement>(null)
  const [cree, setCree] = useState<{ nom: string; lien: LienActivation }>()

  if (!comptes) {
    return (
      <PageConnectee moi={moi} titre="Utilisateurs">
        <p>Cette page est réservée aux administrateurs.</p>
      </PageConnectee>
    )
  }

  return (
    <PageConnectee
      moi={moi}
      titre="Utilisateurs"
      sousTitre="Comptes des deux sociétés"
      action={
        // Toujours là : il reprend le focus à l'annulation.
        <Bouton
          ref={nouveau}
          aria-expanded={creation}
          onClick={() => setCreation(true)}
          className="max-sm:w-full"
        >
          <Plus aria-hidden size={18} />
          Nouveau compte
        </Bouton>
      }
    >
      {cree && <LienATransmettre key={cree.lien.lienActivation} {...cree} />}
      {creation && (
        <NouveauCompte
          fermer={() => {
            nouveau.current?.focus()
            setCreation(false)
          }}
          reussir={(nom, lien) => {
            setCree({ nom, lien })
            setCreation(false)
            void revalidate()
          }}
        />
      )}
      {/* La clé remet la liste entière : le compte créé y est toujours visible. */}
      <Liste key={cree?.lien.lienActivation} comptes={comptes} />
    </PageConnectee>
  )
}

const FILTRES = {
  Tous: (_compte: Compte) => true,
  Actifs: (compte: Compte) => compte.actif,
  Désactivés: (compte: Compte) => !compte.actif,
}

/** Sans majuscules ni accents : « lucia » trouve « Lucía ». */
const simplifier = (texte: string) =>
  texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

function Liste({ comptes }: { comptes: Compte[] }) {
  const [filtre, setFiltre] = useState<keyof typeof FILTRES>('Tous')
  const [recherche, setRecherche] = useState('')
  const champ = useRef<HTMLInputElement>(null)

  const visibles = comptes
    .filter((compte) => FILTRES[filtre](compte))
    .filter(({ nom, email }) => simplifier(`${nom} ${email}`).includes(simplifier(recherche.trim())))

  function effacer() {
    setFiltre('Tous')
    setRecherche('')
    champ.current?.focus()
  }

  return (
    <Bloc>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bord p-3">
        <div role="group" aria-label="Filtrer" className="flex flex-wrap gap-0.5">
          {(Object.keys(FILTRES) as (keyof typeof FILTRES)[]).map((nom) => (
            <button
              key={nom}
              type="button"
              aria-pressed={nom === filtre}
              onClick={() => setFiltre(nom)}
              className={`min-h-11 rounded-md px-3 text-second tabular-nums hover:bg-survol aria-pressed:bg-action-pale aria-pressed:font-semibold aria-pressed:text-action-fort md:min-h-10 ${FOCUS}`}
            >
              {nom} {comptes.filter((compte) => FILTRES[nom](compte)).length}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search aria-hidden size={18} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-second" />
          <input
            ref={champ}
            type="search"
            name="recherche"
            autoComplete="off"
            spellCheck={false}
            aria-label="Chercher une personne"
            placeholder="Chercher une personne…"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className={`min-h-11 w-full rounded-md border border-contour bg-white pr-3 pl-10 text-base placeholder:text-second md:min-h-10 md:text-[15px] ${FOCUS}`}
          />
        </div>
      </div>
      <p role="status" className="sr-only">
        {visibles.length} sur {comptes.length}
      </p>
      {visibles.length === 0 ? (
        <div className="space-y-4 px-5 py-11 text-center">
          <p>Aucun compte trouvé.</p>
          <Bouton genre="secondaire" onClick={effacer}>
            Tout afficher
          </Bouton>
        </div>
      ) : (
        <table className="w-full text-left max-md:block">
          <thead className="border-b border-bord bg-fond text-[13px] text-second max-md:sr-only">
            <tr>
              {['Personne', 'Sociétés', 'Droits', 'Accès'].map((titre) => (
                <th key={titre} scope="col" className="px-4 py-2 font-medium">
                  {titre}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-bord max-md:block">
            {visibles.map((compte) => (
              <Ligne key={compte.id} compte={compte} />
            ))}
          </tbody>
        </table>
      )}
    </Bloc>
  )
}

/** Une ligne de tableau ; sur téléphone, une petite fiche avec ses libellés. */
function Ligne({ compte }: { compte: Compte }) {
  const droits = compte.administrateur ? 'Administrateur' : compte.sensible ? 'Compte sensible' : ''
  const cellule =
    'max-md:flex max-md:justify-between max-md:gap-4 max-md:before:text-second max-md:before:content-[attr(data-titre)] max-md:empty:hidden md:px-4 md:py-2.5'

  return (
    <tr className="hover:bg-fond max-md:block max-md:space-y-1 max-md:px-4 max-md:py-3">
      <td className="max-md:block md:px-4 md:py-2.5">
        <Lien to={`/utilisateurs/${compte.id}`} className="break-words">
          {compte.nom}
        </Lien>
        <p className="text-sm break-all text-second">{compte.email}</p>
      </td>
      <td data-titre="Sociétés" className={cellule} translate="no">
        {compte.societes.map((code) => SOCIETES[code]).join(', ')}
      </td>
      <td data-titre="Droits" className={cellule}>
        {droits}
      </td>
      <td data-titre="Accès" className={cellule}>
        <Etat ton={compte.actif ? 'bon' : 'neutre'}>{compte.actif ? 'Actif' : 'Désactivé'}</Etat>
      </td>
    </tr>
  )
}

function NouveauCompte({
  fermer,
  reussir,
}: {
  fermer: () => void
  reussir: (nom: string, lien: LienActivation) => void
}) {
  const naviguer = useNavigate()
  const { enCours, erreur, envoyer } = useEnvoi()
  const formulaire = useRef<HTMLFormElement>(null)

  useEffect(() => formulaire.current?.querySelector('input')?.focus(), [])

  function creer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const body = lireCompte(evenement.currentTarget)
    void envoyer(async () => {
      if (body.societes.length === 0) return AUCUNE_SOCIETE
      const { statut, data } = await appeler(client.POST('/utilisateurs', { body }))
      if (data) return reussir(data.utilisateur.nom, data)
      if (statut === 401) return naviguer('/connexion')
      if (statut === 409) return 'Cet e-mail a déjà un compte.'
      if (statut === 400) return 'Saisie refusée. Vérifiez le nom et l’e-mail.'
      return statut === 403 ? 'Cette action est réservée aux administrateurs.' : INDISPONIBLE
    })
  }

  return (
    <form ref={formulaire} onSubmit={creer} aria-labelledby="nouveau-compte">
      <Bloc>
        <h2 id="nouveau-compte" className="border-b border-bord px-4 py-3 text-lg font-semibold md:px-6">
          Nouveau compte
        </h2>
        <ChampsCompte />
        <PiedFormulaire erreur={erreur}>
          <Bouton type="submit" enCours={enCours}>
            Créer le compte
          </Bouton>
          <Bouton genre="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
        </PiedFormulaire>
      </Bloc>
    </form>
  )
}
