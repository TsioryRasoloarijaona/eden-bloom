import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Alerte, FOCUS } from './composants.tsx'
import { choisirLangue, type Langue, useLangue, useTextes } from './langue.ts'

const NOMS: Record<Langue, string> = { fr: 'Français', es: 'Español' }

export function ChoixLangue() {
  const { commun, erreurs } = useTextes()
  const actuelle = useLangue()
  const naviguer = useNavigate()
  const [echec, setEchec] = useState(false)

  async function choisir(langue: Langue) {
    setEchec(false)
    const statut = await choisirLangue(langue)
    if (statut === 401) return naviguer('/connexion')
    setEchec(statut !== 204)
  }

  return (
    <div className="space-y-2">
      {/* Au-dessus : en bas du menu, il sortirait de l'écran. */}
      <Alerte>{echec && erreurs.langue}</Alerte>
      <div role="group" aria-label={commun.langue} translate="no" className="flex gap-1">
        {(Object.keys(NOMS) as Langue[]).map((langue) => (
          <button
            key={langue}
            type="button"
            lang={langue}
            aria-pressed={langue === actuelle}
            onClick={() => choisir(langue)}
            className={`min-h-11 touch-manipulation rounded-md px-2.5 text-second hover:bg-survol aria-pressed:font-semibold aria-pressed:text-encre lg:pointer-fine:min-h-9 ${FOCUS}`}
          >
            {NOMS[langue]}
          </button>
        ))}
      </div>
    </div>
  )
}
