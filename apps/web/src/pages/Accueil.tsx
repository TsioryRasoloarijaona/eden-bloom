import { useLoaderData } from 'react-router'
import App from '../App.tsx'
import type { chargerAccueil } from '../chargements.ts'
import { Bloc, PageConnectee, Section } from '../composants.tsx'

// Page provisoire, remplacée par L1-09.
export default function Accueil() {
  const { moi } = useLoaderData<typeof chargerAccueil>()
  return (
    <PageConnectee moi={moi} titre="Accueil">
      <Bloc>
        <Section titre="État du système" aide="Le service et sa base de données.">
          <App />
        </Section>
      </Bloc>
    </PageConnectee>
  )
}
