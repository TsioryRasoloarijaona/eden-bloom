import { useLoaderData } from 'react-router'
import type { chargerMoi } from '../chargements.ts'
import { Bloc, Section } from '../composants.tsx'
import { FicheDossier } from '../FicheDossier.tsx'
import { type Langue, useLangue } from '../langue.ts'

// Page d'exemple, en développement seulement : ses textes restent ici, hors de la version construite.
const TEXTES: Record<Langue, Record<string, [titre: string, contenu: string]>> = {
  fr: {
    resume: ['Dossier fictif', 'Client Exemple, 24 t de tomates, départ prévu le 12 janvier.'],
    lignes: ['Tomate ronde', '24 t commandées, calibre 57-67.'],
    chronologie: ['8 janvier', 'Commande confirmée par la station.'],
    pieces: ['Bon de commande', 'BC-FICTIF-1, version 2.'],
    anomalies: ['Aucune anomalie', 'Rien à signaler sur ce dossier.'],
    marge: ['Marge fictive', '4 900 €.'],
    reglements: ['Facture fictive', '24 000 €, à régler le 28 février.'],
  },
  es: {
    resume: ['Expediente ficticio', 'Cliente Ejemplo, 24 t de tomate, salida prevista el 12 de enero.'],
    lignes: ['Tomate redondo', '24 t pedidas, calibre 57-67.'],
    chronologie: ['8 de enero', 'Pedido confirmado por la central.'],
    pieces: ['Hoja de pedido', 'BC-FICTIF-1, versión 2.'],
    anomalies: ['Sin incidencias', 'Nada que señalar en este expediente.'],
    marge: ['Margen ficticio', '4.900 €.'],
    reglements: ['Factura ficticia', '24.000 €, vencimiento el 28 de febrero.'],
  },
}

export default function ModeleDossier() {
  const { moi } = useLoaderData<typeof chargerMoi>()
  const textes = TEXTES[useLangue()]
  const contenu = (onglet: string) => (
    <Bloc>
      <Section titre={textes[onglet][0]}>
        <p>{textes[onglet][1]}</p>
      </Section>
    </Bloc>
  )
  return (
    <FicheDossier
      moi={moi}
      titre="OP-FICTIF-1"
      onglets={{
        resume: contenu('resume'),
        lignes: contenu('lignes'),
        chronologie: contenu('chronologie'),
        pieces: contenu('pieces'),
        anomalies: contenu('anomalies'),
        marge: contenu('marge'),
        reglements: contenu('reglements'),
      }}
    />
  )
}
