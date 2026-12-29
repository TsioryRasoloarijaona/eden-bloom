import { Link, useLoaderData } from 'react-router'
import { SOCIETES } from '../api.ts'
import App from '../App.tsx'
import { PageConnectee } from '../cadre.tsx'
import type { chargerMoi } from '../chargements.ts'
import { Bloc, FOCUS, Section } from '../composants.tsx'
import { useTextes } from '../langue.ts'
import { adresse, ICONES, pagesDe } from '../menus.ts'

export default function Accueil() {
  const { moi } = useLoaderData<typeof chargerMoi>()
  const { accueil, menus } = useTextes()
  const raccourcis = pagesDe(moi).filter((page) => page !== 'accueil')
  return (
    <PageConnectee moi={moi} titre={accueil.bonjour(moi.nom)} onglet={menus.accueil}>
      {moi.menus.length === 0 && moi.societeActive && (
        <p>
          {accueil.sansRole(SOCIETES[moi.societeActive])}{' '}
          {moi.administrateur ? accueil.gererComptes : accueil.demander}
        </p>
      )}
      {raccourcis.length > 0 && (
        <ul aria-label={accueil.raccourcis} className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {raccourcis.map((page) => {
            const Icone = ICONES[page]
            return (
              <li key={page}>
                <Link
                  to={adresse(page)}
                  className={`flex min-h-14 items-center gap-3 rounded-md border border-bord bg-white px-4 font-medium hover:border-action hover:bg-action-pale ${FOCUS}`}
                >
                  <Icone aria-hidden size={20} strokeWidth={1.75} className="shrink-0 text-action" />
                  {menus[page]}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {moi.administrateur && (
        <Bloc>
          <Section titre={accueil.etatDuSysteme} aide={accueil.etatAide}>
            <App />
          </Section>
        </Bloc>
      )}
    </PageConnectee>
  )
}
