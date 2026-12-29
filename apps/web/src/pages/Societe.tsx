import { useLoaderData, useNavigate } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { appeler, client, type CodeSociete } from '../api.ts'
import { PageSimple } from '../cadre.tsx'
import type { chargerSociete } from '../chargements.ts'
import { Alerte, Bouton, BoutonDeconnexion, Sigle } from '../composants.tsx'
import { useTextes } from '../langue.ts'
import { useEnvoi } from '../useEnvoi.ts'

export default function Societe() {
  const { moi } = useLoaderData<typeof chargerSociete>()
  const naviguer = useNavigate()
  const { societe: t, pays } = useTextes()
  const { enCours, quoi, erreur, envoyer } = useEnvoi()

  const choisir = (code: CodeSociete) =>
    envoyer(async () => {
      const { statut } = await appeler(client.PUT('/moi/societe', { body: { code } }))
      if (statut === 200) return naviguer('/')
      if (statut === 401) return naviguer('/connexion')
      return statut === 403 ? 'societeRefusee' : 'indisponible'
    }, code)

  return (
    <PageSimple titre={t.titre}>
      {moi.societes.length > 1 && <p className="text-second">{t.aide}</p>}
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
                  {pays[code]}
                  {code === moi.societeActive && `, ${t.actuelle}`}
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
