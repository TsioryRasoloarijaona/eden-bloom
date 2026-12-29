import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { CodeSociete, Moi } from './api.ts'
import { PageConnectee, PageInterdite } from './cadre.tsx'
import { FOCUS } from './composants.tsx'
import { useTextes } from './langue.ts'

const ONGLETS = ['resume', 'lignes', 'chronologie', 'pieces', 'anomalies', 'marge', 'reglements'] as const
type Onglet = (typeof ONGLETS)[number]

/** Les prix que montre « Coûts et marge » : il faut avoir le droit de les voir tous. */
const PRIX_DE_LA_MARGE: Record<CodeSociete, Moi['droits']> = {
  EB: ['prix-producteur', 'prix-intersocietes'],
  VX: ['prix-intersocietes', 'prix-client'],
}

function permis(onglet: Onglet, { societeActive, droits, menus }: Moi) {
  if (onglet === 'marge') {
    return societeActive !== null && PRIX_DE_LA_MARGE[societeActive].every((droit) => droits.includes(droit))
  }
  return onglet !== 'reglements' || menus.includes('finance')
}

/**
 * Modèle de toute fiche dossier (R9). Un onglet interdit est absent, mais son contenu
 * est déjà dans le navigateur : l'API ne doit pas envoyer ce que la personne ne peut pas voir.
 */
export function FicheDossier({
  moi,
  titre,
  onglets,
}: {
  moi: Moi
  titre: string
  onglets: Record<Onglet, ReactNode>
}) {
  const { dossier: t } = useTextes()
  const demande = useSearchParams()[0].get('onglet')
  if (!moi.menus.includes('dossiers')) return <PageInterdite moi={moi} />

  const visibles = ONGLETS.filter((onglet) => permis(onglet, moi))
  const ouvert = visibles.find((onglet) => onglet === demande) ?? 'resume'

  return (
    <PageConnectee moi={moi} titre={titre}>
      <nav aria-label={t.onglets} className="border-b border-bord">
        <ul className="-mb-px flex flex-wrap gap-x-1">
          {visibles.map((onglet) => (
            <li key={onglet}>
              <Link
                to={`?onglet=${onglet}`}
                aria-current={onglet === ouvert ? 'page' : undefined}
                className={`flex min-h-11 items-center rounded-t-md border-b-2 border-transparent px-3 text-second hover:bg-survol hover:text-encre aria-[current=page]:border-action aria-[current=page]:font-semibold aria-[current=page]:text-action-fort ${FOCUS}`}
              >
                {t[onglet]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <section key={ouvert} aria-label={t[ouvert]}>
        {onglets[ouvert]}
      </section>
    </PageConnectee>
  )
}
