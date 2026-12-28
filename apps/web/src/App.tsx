import { creerClient } from '@eden-bloom/client'
import { useEffect, useRef, useState } from 'react'

type Etat = 'chargement' | 'operationnel' | 'indisponible'

const client = creerClient(import.meta.env.VITE_API_URL || 'http://localhost:3100')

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

// Page provisoire, remplacée par L1-09.
export default function App() {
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
    <main className="grid min-h-dvh place-items-center bg-stone-50 p-6 text-center text-stone-900">
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-balance sm:text-3xl">ERP Eden Bloom × Veggie X</h1>
        <p ref={message} tabIndex={-1} role="status" className="text-lg">
          {etat === 'chargement' && 'Chargement…'}
          {etat === 'operationnel' && 'Système opérationnel'}
          {etat === 'indisponible' && 'Service indisponible'}
        </p>
        {etat === 'indisponible' && (
          <button
            type="button"
            onClick={reessayer}
            className="min-h-11 rounded-md bg-stone-900 px-5 font-medium text-white hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
          >
            Réessayer
          </button>
        )}
      </div>
    </main>
  )
}
