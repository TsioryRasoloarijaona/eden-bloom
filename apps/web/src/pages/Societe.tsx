import { useLoaderData, useNavigate } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { appeler, client, type CodeSociete, INDISPONIBLE, PAYS } from '../api.ts'
import type { chargerSociete } from '../chargements.ts'
import { Alerte, Bouton, BoutonDeconnexion, PageSimple, Sigle } from '../composants.tsx'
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
      {moi.societes.length > 1 && <p className="text-second">Vous pourrez en changer à tout moment.</p>}
      <Alerte>{erreur}</Alerte>
      <ul className="space-y-2.5">
        {moi.societes.map(({ code, nom }) => (
          <li key={code}>
            <Bouton
              genre="choix"
              enCours={quoi === code}
              occupe={enCours}
              aria-current={code === moi.societeActive || undefined}
              onClick={() => choisir(code)}
              className="gap-3.5 aria-[current]:border-action aria-[current]:bg-action-pale"
            >
              <Sigle code={code} />
              <span className="grow leading-tight">
                <span className="block font-semibold" translate="no">
                  {nom}
                </span>
                <span className="text-sm font-normal text-second">
                  {PAYS[code]}
                  {code === moi.societeActive && ', société actuelle'}
                </span>
              </span>
              <ChevronRight aria-hidden size={18} className="shrink-0 text-second" />
            </Bouton>
          </li>
        ))}
      </ul>
      <BoutonDeconnexion />
    </PageSimple>
  )
}
