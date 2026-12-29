import { useRef, useState } from 'react'

/** Un envoi à la fois. L'action rend le message d'erreur à afficher, ou rien. */
export function useEnvoi() {
  const occupe = useRef(false)
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string>()

  async function envoyer(action: () => Promise<string | void>) {
    if (occupe.current) return
    occupe.current = true
    setEnCours(true)
    setErreur(undefined)
    try {
      setErreur((await action()) || undefined)
    } finally {
      occupe.current = false
      setEnCours(false)
    }
  }

  return { enCours, erreur, envoyer }
}
