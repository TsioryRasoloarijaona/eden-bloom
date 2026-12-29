import { useRef, useState } from 'react'

/**
 * Un envoi à la fois. « quoi » nomme l'action en cours quand la page a plusieurs
 * boutons. L'action rend le message d'erreur à afficher, ou rien.
 */
export function useEnvoi() {
  const occupe = useRef(false)
  const [quoi, setQuoi] = useState<string>()
  const [erreur, setErreur] = useState<string>()

  async function envoyer(action: () => Promise<string | void>, nom = 'envoi') {
    if (occupe.current) return
    occupe.current = true
    setQuoi(nom)
    setErreur(undefined)
    try {
      setErreur((await action()) || undefined)
    } finally {
      occupe.current = false
      setQuoi(undefined)
    }
  }

  return { enCours: quoi !== undefined, quoi, erreur, envoyer }
}
