import { useEffect, useRef, useState } from 'react'
import { client } from './api.ts'
import { Bouton, Etat as Voyant } from './composants.tsx'
import { useTextes } from './langue.ts'

type Etat = 'chargement' | 'operationnel' | 'indisponible'

// Au-delà des 10 s que l'API s'accorde pour répondre.
const DELAI_MS = 12_000

async function lireEtat(): Promise<Etat> {
  try {
    const { data } = await client.GET('/health', { signal: AbortSignal.timeout(DELAI_MS) })
    return data ? 'operationnel' : 'indisponible'
  } catch {
    return 'indisponible'
  }
}

/** État du système, sur l'accueil de l'administrateur. */
export default function App() {
  const { accueil, commun } = useTextes()
  const [etat, setEtat] = useState<Etat>('chargement')
  const message = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    void lireEtat().then(setEtat)
  }, [])

  async function reessayer() {
    // Le bouton va disparaître : le focus passe au message, qui reste.
    message.current?.focus()
    setEtat('chargement')
    setEtat(await lireEtat())
  }

  return (
    <div className="space-y-3">
      <p ref={message} tabIndex={-1} role="status" className="w-fit outline-none">
        {etat === 'chargement' && <Voyant ton="neutre">{commun.chargement}</Voyant>}
        {etat === 'operationnel' && <Voyant ton="bon">{accueil.operationnel}</Voyant>}
        {etat === 'indisponible' && <Voyant ton="bloque">{accueil.indisponible}</Voyant>}
      </p>
      {etat === 'indisponible' && (
        <Bouton genre="secondaire" onClick={reessayer}>
          {commun.reessayer}
        </Bouton>
      )}
    </div>
  )
}
