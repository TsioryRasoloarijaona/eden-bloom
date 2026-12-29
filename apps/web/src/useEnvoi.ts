import { useRef, useState } from 'react'
import { useTextes } from './langue.ts'
import type { CleErreur } from './textes/fr.ts'

/**
 * Un envoi à la fois. « quoi » nomme l'action en cours quand la page a plusieurs
 * boutons. L'action rend la clé du message d'erreur à afficher, ou rien : le message
 * suit ainsi la langue.
 */
export function useEnvoi() {
  const { erreurs } = useTextes()
  const occupe = useRef(false)
  const [quoi, setQuoi] = useState<string>()
  const [erreur, setErreur] = useState<CleErreur>()

  async function envoyer(action: () => Promise<CleErreur | void>, nom = 'envoi') {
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

  return { enCours: quoi !== undefined, quoi, erreur: erreur && erreurs[erreur], envoyer }
}
