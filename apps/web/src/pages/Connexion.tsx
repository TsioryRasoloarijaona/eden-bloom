import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { appeler, client } from '../api.ts'
import { PageSimple } from '../cadre.tsx'
import { Alerte, Bouton, Champ } from '../composants.tsx'
import { useTextes } from '../langue.ts'
import { useEnvoi } from '../useEnvoi.ts'

export default function Connexion() {
  const naviguer = useNavigate()
  const { connexion: t } = useTextes()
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
      if (statut === 400 || statut === 401) return 'identifiants'
      return statut === 429 ? 'tropDEssais' : 'indisponible'
    })
  }

  return (
    <PageSimple titre={t.titre}>
      {vientDActiver && (
        <p role="status" className="font-medium text-bon">
          {t.motDePasseEnregistre}
        </p>
      )}
      <form onSubmit={connecter} className="space-y-5">
        <Alerte>{erreur}</Alerte>
        <Champ id="email" libelle={t.email} type="email" autoComplete="username" spellCheck={false} required />
        <Champ
          id="motDePasse"
          libelle={t.motDePasse}
          type="password"
          autoComplete="current-password"
          required
        />
        <Bouton type="submit" enCours={enCours} className="w-full">
          {t.seConnecter}
        </Bouton>
      </form>
      <p className="text-sm text-second">{t.accesOublie}</p>
    </PageSimple>
  )
}
