import { useLoaderData, useNavigate } from 'react-router'
import { appeler, client, type CodeSociete, INDISPONIBLE } from '../api.ts'
import type { chargerSociete } from '../chargements.ts'
import { Alerte, Bouton, BoutonDeconnexion, PageSimple } from '../composants.tsx'
import { useEnvoi } from '../useEnvoi.ts'

export default function Societe() {
  const { moi } = useLoaderData<typeof chargerSociete>()
  const naviguer = useNavigate()
  const { enCours, quoi, erreur, envoyer } = useEnvoi()

  const choisir = (code: CodeSociete) =>
    envoyer(async () => {
      const { statut } = await appeler(client.PUT('/moi/societe', { body: { code } }))
      if (statut === 200) return naviguer('/')
      if (statut === 401) return naviguer('/connexion')
      return statut === 403 ? 'Vous n’avez plus accès à cette société.' : INDISPONIBLE
    }, code)

  return (
    <PageSimple titre="Pour quelle société travaillez-vous ?">
      <Alerte>{erreur}</Alerte>
      <ul className="space-y-3">
        {moi.societes.map(({ code, nom }) => (
          <li key={code}>
            <Bouton
              genre="secondaire"
              enCours={quoi === code}
              occupe={enCours}
              aria-current={code === moi.societeActive || undefined}
              onClick={() => choisir(code)}
              className="w-full text-left aria-[current]:border-2 aria-[current]:border-marque"
            >
              <span translate="no">{nom}</span>
            </Bouton>
          </li>
        ))}
      </ul>
      <BoutonDeconnexion />
    </PageSimple>
  )
}
