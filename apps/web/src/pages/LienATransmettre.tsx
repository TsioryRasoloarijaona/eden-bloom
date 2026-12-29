import { useState } from 'react'
import type { Lien } from '../api.ts'
import { Bouton, Champ } from '../composants.tsx'

const DATE = new Intl.DateTimeFormat('fr', { dateStyle: 'long', timeStyle: 'short' })

export default function LienATransmettre({ lien, nom }: { lien: Lien; nom: string }) {
  const [copie, setCopie] = useState('')

  async function copier() {
    try {
      await navigator.clipboard.writeText(lien.lienActivation)
      setCopie('Lien copié.')
    } catch {
      setCopie('Copie impossible : sélectionnez le lien à la main.')
    }
  }

  return (
    <section aria-label="Lien à transmettre" className="space-y-3 border-l-4 border-marque bg-white p-4">
      <p role="status">
        Transmettez ce lien à {nom}. Il sert une seule fois, jusqu’au{' '}
        {DATE.format(new Date(lien.expireLe))}, et ne sera plus affiché.
      </p>
      <Champ
        id="lien"
        libelle="Lien d’activation"
        value={lien.lienActivation}
        readOnly
        onFocus={(e) => e.target.select()}
      />
      <Bouton genre="secondaire" onClick={copier}>
        Copier
      </Bouton>
      <p role="status">{copie}</p>
    </section>
  )
}
