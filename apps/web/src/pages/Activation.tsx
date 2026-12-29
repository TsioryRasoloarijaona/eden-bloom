import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { appeler, client } from '../api.ts'
import { PageSimple } from '../cadre.tsx'
import { Alerte, Bouton, Champ } from '../composants.tsx'
import { useTextes } from '../langue.ts'
import { useEnvoi } from '../useEnvoi.ts'

const LONGUEUR_MIN = 12

export default function Activation() {
  const naviguer = useNavigate()
  const { activation: t } = useTextes()
  // Après le # : le navigateur n'envoie jamais le jeton dans une adresse.
  const jeton = new URLSearchParams(useLocation().hash.slice(1)).get('jeton')
  const { enCours, erreur, envoyer } = useEnvoi()

  if (!jeton) {
    return (
      <PageSimple titre={t.titreSansLien}>
        <Alerte>{t.lienIncomplet}</Alerte>
      </PageSimple>
    )
  }

  function activer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const saisie = new FormData(evenement.currentTarget)
    const motDePasse = String(saisie.get('motDePasse'))
    void envoyer(async () => {
      if (motDePasse.length < LONGUEUR_MIN) return 'motDePasseCourt'
      if (motDePasse !== saisie.get('confirmation')) return 'motsDePasseDifferents'
      const { statut } = await appeler(
        client.POST('/activation', { body: { jeton: jeton!, motDePasse } }),
      )
      if (statut === 204) return naviguer('/connexion', { replace: true, state: 'active' })
      return statut === 400 ? 'lienExpire' : 'indisponible'
    })
  }

  return (
    <PageSimple titre={t.titre}>
      <form onSubmit={activer} className="space-y-5">
        <Alerte>{erreur}</Alerte>
        <Champ
          id="motDePasse"
          libelle={t.nouveau}
          aide={t.aide}
          type="password"
          autoComplete="new-password"
          maxLength={200}
          required
        />
        <Champ
          id="confirmation"
          libelle={t.confirmer}
          type="password"
          autoComplete="new-password"
          maxLength={200}
          required
        />
        <Bouton type="submit" enCours={enCours} className="w-full">
          {t.enregistrer}
        </Bouton>
      </form>
    </PageSimple>
  )
}
