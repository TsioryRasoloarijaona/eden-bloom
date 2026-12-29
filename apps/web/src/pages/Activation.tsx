import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { appeler, client, INDISPONIBLE } from '../api.ts'
import { Alerte, Bouton, Champ, PageSimple } from '../composants.tsx'
import { useEnvoi } from '../useEnvoi.ts'

const LONGUEUR_MIN = 12

export default function Activation() {
  const naviguer = useNavigate()
  // Après le # : le navigateur n'envoie jamais le jeton dans une adresse.
  const jeton = new URLSearchParams(useLocation().hash.slice(1)).get('jeton')
  const { enCours, erreur, envoyer } = useEnvoi()

  if (!jeton) {
    return (
      <PageSimple titre="Activer votre compte">
        <Alerte>Lien incomplet. Ouvrez le lien reçu en entier, ou demandez-en un nouveau.</Alerte>
      </PageSimple>
    )
  }

  function activer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const saisie = new FormData(evenement.currentTarget)
    const motDePasse = String(saisie.get('motDePasse'))
    void envoyer(async () => {
      if (motDePasse.length < LONGUEUR_MIN) {
        return `Le mot de passe doit avoir au moins ${LONGUEUR_MIN} caractères.`
      }
      if (motDePasse !== saisie.get('confirmation')) {
        return 'Les deux mots de passe sont différents.'
      }
      const { statut } = await appeler(
        client.POST('/activation', { body: { jeton: jeton!, motDePasse } }),
      )
      if (statut === 204) return naviguer('/connexion', { replace: true, state: 'active' })
      return statut === 400
        ? 'Lien expiré ou déjà utilisé. Demandez un nouveau lien à votre administrateur.'
        : INDISPONIBLE
    })
  }

  return (
    <PageSimple titre="Choisir votre mot de passe">
      <form onSubmit={activer} className="space-y-5">
        <Alerte>{erreur}</Alerte>
        <Champ
          id="motDePasse"
          libelle="Nouveau mot de passe"
          aide={`Au moins ${LONGUEUR_MIN} caractères.`}
          type="password"
          autoComplete="new-password"
          maxLength={200}
          required
        />
        <Champ
          id="confirmation"
          libelle="Confirmer le mot de passe"
          type="password"
          autoComplete="new-password"
          maxLength={200}
          required
        />
        <Bouton type="submit" enCours={enCours} className="w-full">
          Enregistrer le mot de passe
        </Bouton>
      </form>
    </PageSimple>
  )
}
