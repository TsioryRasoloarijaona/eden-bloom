import { useEffect, useRef } from 'react'
import type { Lien } from '../api.ts'
import { BoutonCopier, Champ } from '../composants.tsx'

const DATE = new Intl.DateTimeFormat('fr', { dateStyle: 'long', timeStyle: 'short' })

/** À monter avec key={lien.lienActivation} : tout repart de zéro pour un autre lien. */
export default function LienATransmettre({ lien, nom }: { lien: Lien; nom: string }) {
  const section = useRef<HTMLElement>(null)

  // Le lien n'est montré qu'une fois : l'amener à l'écran, le clavier avec.
  useEffect(() => section.current?.focus(), [])

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label="Lien à transmettre"
      className="space-y-4 rounded-md border border-action/40 bg-action-pale p-4 outline-none"
    >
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
      <BoutonCopier texte={lien.lienActivation} libelle="Copier" copie="Lien copié." />
    </section>
  )
}
