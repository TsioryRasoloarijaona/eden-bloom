import { useEffect, useRef } from 'react'
import type { Lien } from '../api.ts'
import { BoutonCopier, Champ } from '../composants.tsx'
import { useLangue, useTextes } from '../langue.ts'

/** À monter avec key={lien.lienActivation} : tout repart de zéro pour un autre lien. */
export default function LienATransmettre({ lien, nom }: { lien: Lien; nom: string }) {
  const { lien: t } = useTextes()
  const date = new Intl.DateTimeFormat(useLangue(), { dateStyle: 'long', timeStyle: 'short' })
  const section = useRef<HTMLElement>(null)

  // Le lien n'est montré qu'une fois : l'amener à l'écran, le clavier avec.
  useEffect(() => section.current?.focus(), [])

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label={t.titre}
      className="space-y-4 rounded-md border border-action/40 bg-action-pale p-4 outline-none"
    >
      <p role="status">{t.message(nom, date.format(new Date(lien.expireLe)))}</p>
      <Champ
        id="lien"
        libelle={t.libelle}
        value={lien.lienActivation}
        readOnly
        onFocus={(e) => e.target.select()}
      />
      <BoutonCopier texte={lien.lienActivation} libelle={t.copier} copie={t.copie} />
    </section>
  )
}
