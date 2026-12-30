import { type LucideIcon, Search, User } from 'lucide-react'
import { type FocusEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { appeler, client, type Moi, type Resultat } from './api.ts'
import { FOCUS } from './composants.tsx'
import { useTextes } from './langue.ts'
import { adresse, ICONES, pagesDe } from './menus.ts'
import { simplifier } from './simplifier.ts'

/** Comme l'API : en dessous, elle refuse. */
const LONGUEUR_MIN = 2
const PAUSE_MS = 250

/** Chaque module ajoute sa sorte de résultat. */
const SORTES: Record<Resultat['sorte'], { icone: LucideIcon; adresse: (id: string) => string }> = {
  utilisateur: { icone: User, adresse: (id) => `/utilisateurs/${id}` },
}

/** Les pages du menu tout de suite, puis ce que le serveur trouve ; lui seul trie ce qui est permis (R8). */
export function Recherche({ moi }: { moi: Moi }) {
  const { menus, recherche: t } = useTextes()
  const naviguer = useNavigate()
  const [texte, setTexte] = useState('')
  const [ouverte, setOuverte] = useState(false)
  // resultats absent : le serveur n'a pas répondu.
  const [reponse, setReponse] = useState<{ demande: string; resultats?: Resultat[] }>()
  const zone = useRef<HTMLElement>(null)
  const champ = useRef<HTMLInputElement>(null)

  const demande = texte.trim()
  const active = simplifier(demande).length >= LONGUEUR_MIN

  useEffect(() => {
    if (!active) return
    let depassee = false
    const attente = setTimeout(async () => {
      const { statut, data } = await appeler(
        client.GET('/recherche', { params: { query: { texte: demande } } }),
      )
      if (depassee) return
      if (statut === 401) return void naviguer('/connexion')
      setReponse({ demande, resultats: data })
    }, PAUSE_MS)
    return () => {
      depassee = true
      clearTimeout(attente)
    }
  }, [active, demande, naviguer])

  const recue = reponse?.demande === demande ? reponse : undefined
  const propositions = active
    ? [
        ...pagesDe(moi)
          .filter((page) => simplifier(menus[page]).includes(simplifier(demande)))
          .map((page) => ({ vers: adresse(page), icone: ICONES[page], titre: menus[page], detail: '' })),
        ...(recue?.resultats ?? []).map(({ sorte, id, titre, detail }) => ({
          vers: SORTES[sorte].adresse(id),
          icone: SORTES[sorte].icone,
          titre,
          detail,
        })),
      ]
    : []

  let message = ''
  if (active && !recue) message = t.enCours
  else if (active && !recue?.resultats) message = t.indisponible
  else if (active && propositions.length === 0) message = t.rien(demande)

  function auClavier(evenement: KeyboardEvent) {
    if (evenement.key === 'Escape') {
      evenement.preventDefault() // le navigateur viderait le champ
      champ.current?.focus() // rouvre la liste : fermer après
      setOuverte(false)
      return
    }
    const liens = [...zone.current!.querySelectorAll('a')]
    if (evenement.key === 'Enter' && evenement.target === champ.current) return liens[0]?.click()
    const pas = { ArrowDown: 1, ArrowUp: -1 }[evenement.key]
    if (!pas) return
    evenement.preventDefault()
    setOuverte(true)
    if (liens.length === 0) return
    const rang = liens.indexOf(document.activeElement as HTMLAnchorElement) + pas
    if (rang < 0) champ.current?.focus()
    else liens[Math.min(rang, liens.length - 1)].focus()
  }

  function quitter({ relatedTarget }: FocusEvent) {
    if (!zone.current?.contains(relatedTarget)) setOuverte(false)
  }

  function choisir() {
    setTexte('')
    setOuverte(false)
  }

  return (
    <search
      ref={zone}
      onKeyDown={auClavier}
      onBlur={quitter}
      className="block border-b border-bord bg-white px-4 py-2 md:px-8"
    >
      <div className="relative max-w-xl">
        <Search aria-hidden size={18} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-second" />
        <input
          ref={champ}
          type="search"
          name="recherche-globale"
          autoComplete="off"
          spellCheck={false}
          maxLength={100}
          aria-label={t.libelle}
          placeholder={t.indice}
          value={texte}
          onFocus={() => setOuverte(true)}
          onClick={() => setOuverte(true)}
          onChange={(e) => {
            setTexte(e.target.value)
            setOuverte(true)
          }}
          className={`block min-h-11 w-full rounded-md border border-contour bg-white pr-3 pl-10 text-base placeholder:text-second md:pointer-fine:min-h-10 md:text-[15px] ${FOCUS}`}
        />
        {active && ouverte && (
          // tabIndex : Safari ne donne pas le focus à un lien touché ; sans lui, la liste se fermerait avant le clic.
          <div
            tabIndex={-1}
            className="absolute inset-x-0 top-full z-10 mt-1 max-h-[60dvh] overflow-y-auto rounded-md border border-contour bg-white p-1 outline-none"
          >
            {propositions.length > 0 && (
              <ul>
                {propositions.map(({ vers, icone: Icone, titre, detail }) => (
                  <li key={vers}>
                    <Link
                      to={vers}
                      state={{ focus: true }}
                      onClick={choisir}
                      className={`flex min-h-11 items-center gap-2.5 rounded-sm px-2.5 py-1.5 hover:bg-survol ${FOCUS}`}
                    >
                      <Icone aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-second" />
                      <span className="min-w-0 leading-tight">
                        <span className="block break-words">{titre}</span>
                        {detail && <span className="block text-sm break-all text-second">{detail}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {message && (
              <p aria-hidden className="px-2.5 py-2.5 break-words text-second">
                {message}
              </p>
            )}
          </div>
        )}
        {/* Toujours là : un lecteur d'écran n'annonce que ce qui change dans une zone présente. */}
        <p role="status" className="sr-only">
          {message || (active && t.nombre(propositions.length))}
        </p>
      </div>
    </search>
  )
}
