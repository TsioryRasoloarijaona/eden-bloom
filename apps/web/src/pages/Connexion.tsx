import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { appeler, client, INDISPONIBLE, TROP_D_ESSAIS } from '../api.ts'
import { Alerte, Bouton, Champ, PageSimple } from '../composants.tsx'
import { useEnvoi } from '../useEnvoi.ts'

export default function Connexion() {
  const naviguer = useNavigate()
  const vientDActiver = useLocation().state === 'active'
  const { enCours, erreur, envoyer } = useEnvoi()

  function connecter(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const saisie = new FormData(evenement.currentTarget)
    void envoyer(async () => {
      const { statut, data } = await appeler(
        client.POST('/connexion', {
          body: {
            email: String(saisie.get('email')),
            motDePasse: String(saisie.get('motDePasse')),
          },
        }),
      )
      if (data) return naviguer(data.etape === 'connecte' ? '/' : '/code')
      if (statut === 400 || statut === 401) return 'E-mail ou mot de passe incorrect.'
      return statut === 429 ? TROP_D_ESSAIS : INDISPONIBLE
    })
  }

  return (
    <PageSimple titre="Connexion">
      {vientDActiver && (
        <p role="status" className="font-medium text-bon">
          Mot de passe enregistré. Vous pouvez vous connecter.
        </p>
      )}
      <form onSubmit={connecter} className="space-y-5">
        <Alerte>{erreur}</Alerte>
        <Champ id="email" libelle="E-mail" type="email" autoComplete="username" spellCheck={false} required />
        <Champ
          id="motDePasse"
          libelle="Mot de passe"
          type="password"
          autoComplete="current-password"
          required
        />
        <Bouton type="submit" enCours={enCours} className="w-full">
          Se connecter
        </Bouton>
      </form>
      <p className="text-sm text-second">
        Accès oublié&nbsp;? Demandez un nouveau lien à votre administrateur.
      </p>
    </PageSimple>
  )
}
