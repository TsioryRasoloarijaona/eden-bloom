import { Plus, Search } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useLoaderData, useLocation, useNavigate, useNavigationType, useRevalidator } from 'react-router'
import { appeler, client, type Compte, type Lien as LienActivation, type Role, SOCIETES } from '../api.ts'
import { PageConnectee, PageInterdite } from '../cadre.tsx'
import type { chargerUtilisateurs } from '../chargements.ts'
import { Bloc, Bouton, Etat, FOCUS, Lien, PiedFormulaire } from '../composants.tsx'
import { useTextes } from '../langue.ts'
import { simplifier } from '../simplifier.ts'
import type { Textes } from '../textes/fr.ts'
import { useEnvoi } from '../useEnvoi.ts'
import ChampsCompte from './ChampsCompte.tsx'
import LienATransmettre from './LienATransmettre.tsx'
import { lireCompte } from './lireCompte.ts'

const FILTRES = {
  tous: (_compte: Compte) => true,
  actifs: (compte: Compte) => compte.actif,
  desactives: (compte: Compte) => !compte.actif,
}

type Criteres = { filtre: keyof typeof FILTRES; role: Role | ''; recherche: string }
const SANS_CRITERE: Criteres = { filtre: 'tous', role: '', recherche: '' }

/** Ceux de la dernière visite, repris seulement au retour d'une fiche. */
let derniers = SANS_CRITERE

export default function Utilisateurs() {
  const { moi, comptes } = useLoaderData<typeof chargerUtilisateurs>()
  const { revalidate } = useRevalidator()
  const { menus, utilisateurs: t } = useTextes()
  const retour = useLocation().state === 'retour'
  const precedent = useNavigationType() === 'POP'
  const [criteres, setCriteres] = useState(retour || precedent ? derniers : SANS_CRITERE)
  const [creation, setCreation] = useState(false)
  const nouveau = useRef<HTMLButtonElement>(null)
  const [cree, setCree] = useState<{ nom: string; lien: LienActivation }>()

  useEffect(() => {
    derniers = criteres
  }, [criteres])

  if (!comptes) return <PageInterdite moi={moi} />

  return (
    <PageConnectee
      moi={moi}
      titre={menus.utilisateurs}
      sousTitre={t.sousTitre}
      action={
        // Toujours là : il reprend le focus à l'annulation.
        <Bouton
          ref={nouveau}
          aria-expanded={creation}
          onClick={() => setCreation(true)}
          className="max-sm:w-full"
        >
          <Plus aria-hidden size={18} />
          {t.nouveau}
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
            // Toute la liste : le compte créé y est toujours visible.
            setCriteres(SANS_CRITERE)
            void revalidate()
          }}
        />
      )}
      <Liste comptes={comptes} criteres={criteres} changer={setCriteres} />
    </PageConnectee>
  )
}

function Liste({
  comptes,
  criteres,
  changer,
}: {
  comptes: Compte[]
  criteres: Criteres
  changer: (criteres: Criteres) => void
}) {
  const { roles: nomsRoles, utilisateurs: t } = useTextes()
  const { filtre, role, recherche } = criteres
  const champ = useRef<HTMLInputElement>(null)

  const visibles = comptes
    .filter((compte) => FILTRES[filtre](compte))
    .filter(({ roles }) => !role || roles.some((r) => r.role === role))
    .filter(({ nom, email }) => simplifier(`${nom} ${email}`).includes(simplifier(recherche.trim())))

  function effacer() {
    changer(SANS_CRITERE)
    champ.current?.focus()
  }

  return (
    <Bloc>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bord p-3">
        <div role="group" aria-label={t.filtrer} className="flex flex-wrap gap-0.5">
          {(Object.keys(FILTRES) as (keyof typeof FILTRES)[]).map((nom) => (
            <button
              key={nom}
              type="button"
              aria-pressed={nom === filtre}
              onClick={() => changer({ ...criteres, filtre: nom })}
              className={`min-h-11 rounded-md px-3 text-second tabular-nums hover:bg-survol aria-pressed:bg-action-pale aria-pressed:font-semibold aria-pressed:text-action-fort md:pointer-fine:min-h-10 ${FOCUS}`}
            >
              {t[nom]} {comptes.filter((compte) => FILTRES[nom](compte)).length}
            </button>
          ))}
        </div>
        <select
          name="role"
          aria-label={t.filtrerParRole}
          value={role}
          onChange={(e) => changer({ ...criteres, role: e.target.value as Role | '' })}
          className={`min-h-11 rounded-md border border-contour bg-white px-3 text-base max-sm:w-full sm:ml-auto md:pointer-fine:min-h-10 md:text-[15px] ${FOCUS}`}
        >
          <option value="">{t.tousLesRoles}</option>
          {Object.entries(nomsRoles).map(([valeur, nom]) => (
            <option key={valeur} value={valeur}>
              {nom}
            </option>
          ))}
        </select>
        <div className="relative w-full sm:w-72">
          <Search aria-hidden size={18} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-second" />
          <input
            ref={champ}
            type="search"
            name="recherche"
            autoComplete="off"
            spellCheck={false}
            aria-label={t.chercher}
            placeholder={`${t.chercher}…`}
            value={recherche}
            onChange={(e) => changer({ ...criteres, recherche: e.target.value })}
            className={`min-h-11 w-full rounded-md border border-contour bg-white pr-3 pl-10 text-base placeholder:text-second md:pointer-fine:min-h-10 md:text-[15px] ${FOCUS}`}
          />
        </div>
      </div>
      <p role="status" className="sr-only">
        {t.nombre(visibles.length, comptes.length)}
      </p>
      {visibles.length === 0 ? (
        <div className="space-y-4 px-5 py-11 text-center">
          <p>{t.aucun}</p>
          <Bouton genre="secondaire" onClick={effacer}>
            {t.toutAfficher}
          </Bouton>
        </div>
      ) : (
        <table className="w-full text-left max-md:block">
          <thead className="border-b border-bord bg-fond text-[13px] text-second max-md:sr-only">
            <tr>
              {[t.personne, t.societes, t.roles, t.droits, t.acces].map((titre) => (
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

/** « EB : Achats, Qualité » : une ligne par société ; la direction vaut pour les deux. */
function lignesDeRoles({ societes, roles }: Compte, textes: Textes): string[] {
  const parSociete = societes.flatMap((code) => {
    const noms = roles
      .filter((r) => r.societe === code && r.role !== 'direction')
      .map((r) => textes.roles[r.role])
    return noms.length > 0 ? [textes.utilisateurs.rolesDe(code, noms.join(', '))] : []
  })
  return roles.some((r) => r.role === 'direction') ? [textes.roles.direction, ...parSociete] : parSociete
}

/** Une ligne de tableau ; sur téléphone, une petite fiche avec ses libellés. */
function Ligne({ compte }: { compte: Compte }) {
  const textes = useTextes()
  const { commun, utilisateurs: t } = textes
  const droits = compte.administrateur ? commun.administrateur : compte.sensible ? commun.compteSensible : ''
  const roles = lignesDeRoles(compte, textes)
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
      <td data-titre={t.societes} className={cellule} translate="no">
        {compte.societes.map((code) => SOCIETES[code]).join(', ')}
      </td>
      <td data-titre={t.roles} className={cellule}>
        {roles.length > 0 && (
          <div className="max-md:text-right">
            {roles.map((ligne) => (
              <p key={ligne}>{ligne}</p>
            ))}
          </div>
        )}
      </td>
      <td data-titre={t.droits} className={cellule}>
        {droits}
      </td>
      <td data-titre={t.acces} className={cellule}>
        <Etat ton={compte.actif ? 'bon' : 'neutre'}>{compte.actif ? commun.actif : commun.desactive}</Etat>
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
  const { commun, utilisateurs: t } = useTextes()
  const { enCours, erreur, envoyer } = useEnvoi()
  const formulaire = useRef<HTMLFormElement>(null)

  useEffect(() => formulaire.current?.querySelector('input')?.focus(), [])

  function creer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const { roles, ...saisie } = lireCompte(evenement.currentTarget)
    const body = roles.length > 0 ? { ...saisie, roles } : saisie
    void envoyer(async () => {
      if (body.societes.length === 0) return 'aucuneSociete'
      const { statut, data } = await appeler(client.POST('/utilisateurs', { body }))
      if (data) return reussir(data.utilisateur.nom, data)
      if (statut === 401) return naviguer('/connexion')
      if (statut === 409) return 'emailPris'
      if (statut === 400) return 'saisieRefusee'
      return statut === 403 ? 'reserveAdministrateurs' : 'indisponible'
    })
  }

  return (
    <form ref={formulaire} onSubmit={creer} aria-labelledby="nouveau-compte">
      <Bloc>
        <h2 id="nouveau-compte" className="border-b border-bord px-4 py-3 text-lg font-semibold md:px-6">
          {t.nouveau}
        </h2>
        <ChampsCompte />
        <PiedFormulaire erreur={erreur}>
          <Bouton type="submit" enCours={enCours}>
            {t.creer}
          </Bouton>
          <Bouton genre="secondaire" onClick={fermer}>
            {commun.annuler}
          </Bouton>
        </PiedFormulaire>
      </Bloc>
    </form>
  )
}
