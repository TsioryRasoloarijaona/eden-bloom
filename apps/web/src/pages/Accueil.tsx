import { useLoaderData } from 'react-router'
import App from '../App.tsx'
import type { chargerAccueil } from '../chargements.ts'
import { Lien, PageConnectee } from '../composants.tsx'

// Page provisoire, remplacée par L1-09.
export default function Accueil() {
  const { moi } = useLoaderData<typeof chargerAccueil>()
  return (
    <PageConnectee moi={moi} titre="Accueil">
      {moi.societes.length > 1 && <Lien to="/societe">Changer de société</Lien>}
      <App />
    </PageConnectee>
  )
}
