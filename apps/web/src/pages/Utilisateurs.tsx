import { type FormEvent, useRef, useState } from 'react'
import { useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { appeler, client, INDISPONIBLE, type Lien as LienActivation, SOCIETES } from '../api.ts'
import type { chargerUtilisateurs } from '../chargements.ts'
import { Alerte, Bouton, Lien, PageConnectee } from '../composants.tsx'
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
    <PageConnectee moi={moi} titre="Utilisateurs">
      {cree && <LienATransmettre key={cree.lien.lienActivation} {...cree} />}
      {/* Toujours là : il garde le focus à l'ouverture et le reprend à l'annulation. */}
      <Bouton ref={nouveau} aria-expanded={creation} onClick={() => setCreation(true)}>
        Nouveau compte
      </Bouton>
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
      {comptes.length === 0 ? (
        <p>Aucun compte pour l’instant.</p>
      ) : (
        <ul className="divide-y divide-stone-300 border-y border-stone-300">
          {comptes.map((compte) => (
            <li key={compte.id} className="grid gap-x-6 py-3 sm:grid-cols-[2fr_2fr_1fr] sm:items-center">
              <div className="min-w-0">
                <Lien to={`/utilisateurs/${compte.id}`} className="break-words">
                  {compte.nom}
                </Lien>
                <p className="text-sm break-all text-stone-600">{compte.email}</p>
              </div>
              <p translate="no">{compte.societes.map((code) => SOCIETES[code]).join(', ')}</p>
              <p className="text-sm">
                {[!compte.actif && 'Désactivé', compte.administrateur && 'Administrateur']
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </PageConnectee>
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
    <form onSubmit={creer} className="max-w-md space-y-5 border border-stone-300 bg-white p-5">
      <h2 className="text-lg font-semibold">Nouveau compte</h2>
      <ChampsCompte />
      <Alerte>{erreur}</Alerte>
      <div className="flex flex-wrap gap-3">
        <Bouton type="submit" enCours={enCours}>
          Créer le compte
        </Bouton>
        <Bouton genre="secondaire" onClick={fermer}>
          Annuler
        </Bouton>
      </div>
    </form>
  )
}
