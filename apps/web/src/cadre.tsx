import { ChevronsUpDown, Menu, X } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigation } from 'react-router'
import { type Moi, SOCIETES } from './api.ts'
import { ChoixLangue } from './ChoixLangue.tsx'
import { Alerte, Bouton, BoutonDeconnexion, FOCUS, Sigle } from './composants.tsx'
import { useTextes } from './langue.ts'
import { Logo } from './Logo.tsx'
import { adresse, ICONES, type Page, pagesDe } from './menus.ts'
import { Recherche } from './Recherche.tsx'

/** Autour de toutes les pages : montre l'attente pendant qu'une autre se charge. */
export function Cadre() {
  const { commun } = useTextes()
  const attente = useNavigation().state !== 'idle'
  return (
    <>
      <Outlet />
      {attente && (
        <p
          role="status"
          className="attente fixed inset-x-0 top-0 z-20 bg-nuit py-1 text-center text-sm font-medium text-white"
        >
          {commun.chargement}
        </p>
      )}
    </>
  )
}

function useTitre(titre: string) {
  useEffect(() => {
    document.title = `${titre} – ERP Eden Bloom × Veggie X`
  }, [titre])
}

/** Pages hors session : l'identité à gauche, une colonne étroite à droite. */
export function PageSimple({ titre, children }: { titre: string; children: ReactNode }) {
  const { commun } = useTextes()
  useTitre(titre)
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-white md:grid-cols-[minmax(18rem,5fr)_7fr] md:grid-rows-1">
      <header className="bg-nuit px-5 py-4 text-white md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:justify-between md:p-10">
        <p className="flex items-center gap-3 font-semibold md:text-lg" translate="no">
          <Logo sombre className="h-6 md:h-9" />
          Eden Bloom × Veggie X
        </p>
        <p className="hidden max-w-[17em] text-[1.625rem] leading-snug font-medium tracking-tight text-balance md:block">
          {commun.slogan}
        </p>
        <p className="hidden text-sm text-white/75 md:block">{commun.reserve}</p>
      </header>
      <main className="mx-auto w-full max-w-[26rem] space-y-6 px-5 py-9 md:my-auto">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{titre}</h1>
        {children}
        <ChoixLangue />
      </main>
    </div>
  )
}

function SocieteActive({ moi }: { moi: Moi }) {
  const { commun, pays } = useTextes()
  const code = moi.societeActive
  if (!code) return <span />
  const contenu = (
    <>
      <Sigle code={code} />
      <span className="min-w-0 grow leading-tight">
        <span className="block truncate font-semibold" translate="no">
          {SOCIETES[code]}
        </span>
        <span className="text-[13px] text-second">{pays[code]}</span>
      </span>
    </>
  )
  const forme = 'flex min-h-13 min-w-0 items-center gap-2.5 rounded-md lg:border lg:border-bord lg:p-2'
  if (moi.societes.length < 2) return <div className={forme}>{contenu}</div>
  return (
    <Link to="/societe" className={`${forme} hover:bg-survol ${FOCUS}`}>
      {contenu}
      <span className="sr-only">{commun.changerDeSociete}</span>
      <ChevronsUpDown aria-hidden size={18} className="shrink-0 text-second" />
    </Link>
  )
}

function LienMenu({ page, onClick }: { page: Page; onClick: () => void }) {
  const { menus } = useTextes()
  const Icone = ICONES[page]
  return (
    <li>
      <NavLink
        to={adresse(page)}
        end={page === 'accueil'}
        onClick={onClick}
        className={`flex min-h-11 items-center gap-2.5 rounded-md px-2.5 hover:bg-survol aria-[current=page]:bg-action-pale aria-[current=page]:font-semibold aria-[current=page]:text-action-fort lg:pointer-fine:min-h-9.5 ${FOCUS}`}
      >
        <Icone aria-hidden size={18} strokeWidth={1.75} className="shrink-0" />
        {menus[page]}
      </NavLink>
    </li>
  )
}

/** Pages de travail : société active, menu, recherche, personne connectée. onglet : titre du navigateur, si autre. */
export function PageConnectee({
  moi,
  titre,
  onglet = titre,
  avant,
  sousTitre,
  action,
  children,
}: {
  moi: Moi
  titre: string
  onglet?: string
  avant?: ReactNode
  sousTitre?: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  const { commun } = useTextes()
  useTitre(onglet)
  const occupee = useNavigation().state !== 'idle'
  const [ouvert, setOuvert] = useState(false)
  const contenu = useRef<HTMLElement>(null)
  // Sur téléphone et tablette, le menu se replie ; sur ordinateur, il est toujours là.
  const repli = ouvert ? '' : 'max-lg:hidden'
  const menu = useRef<HTMLButtonElement>(null)
  const { key, state } = useLocation()

  // Après un résultat de recherche, le lien suivi a disparu : le focus passe au contenu.
  useEffect(() => {
    if (state?.focus) contenu.current?.focus()
  }, [key, state])

  useEffect(() => {
    if (!ouvert) return
    const fermer = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOuvert(false)
      menu.current?.focus()
    }
    document.addEventListener('keydown', fermer)
    return () => document.removeEventListener('keydown', fermer)
  }, [ouvert])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14.75rem_minmax(0,1fr)]">
      <a
        href="#contenu"
        onClick={(e) => {
          e.preventDefault()
          contenu.current?.focus()
        }}
        className={`fixed top-2 left-2 z-20 -translate-y-20 rounded-md bg-nuit px-4 py-2.5 font-medium text-white focus:translate-y-0 ${FOCUS}`}
      >
        {commun.allerAuContenu}
      </a>
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b border-bord bg-white px-4 py-1.5 md:px-8 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:items-stretch lg:gap-3.5 lg:overflow-y-auto lg:[scrollbar-width:thin] lg:border-r lg:border-b-0 lg:p-3">
        <p className="hidden items-center gap-2.5 px-2 pt-1.5 text-sm font-semibold lg:flex" translate="no">
          <Logo className="h-5" />
          Eden Bloom × Veggie X
        </p>
        <SocieteActive moi={moi} />
        <Bouton
          ref={menu}
          genre="icone"
          aria-expanded={ouvert}
          aria-controls="menu"
          onClick={() => setOuvert(!ouvert)}
          className="lg:hidden"
        >
          {ouvert ? <X aria-hidden size={20} /> : <Menu aria-hidden size={20} />}
          <span className="sr-only">{commun.menu}</span>
        </Bouton>
        <nav id="menu" aria-label={commun.menuPrincipal} className={`col-span-2 py-2 lg:py-0 ${repli}`}>
          <ul className="space-y-0.5">
            {pagesDe(moi).map((page) => (
              // Deux pages du même modèle se suivent sans tout remonter : fermer le menu ici.
              <LienMenu key={page} page={page} onClick={() => setOuvert(false)} />
            ))}
          </ul>
        </nav>
        <div
          className={`col-span-2 space-y-1.5 border-t border-bord py-2 lg:mt-auto lg:pb-0 ${repli}`}
        >
          <ChoixLangue />
          <div className="flex flex-wrap items-center gap-2 pl-2">
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate">{moi.nom}</p>
              {moi.administrateur && <p className="text-[13px] text-second">{commun.administrateur}</p>}
            </div>
            <BoutonDeconnexion compact />
          </div>
        </div>
      </header>
      <div className="min-w-0">
        <Recherche moi={moi} />
        <main
          ref={contenu}
          id="contenu"
          tabIndex={-1}
          aria-busy={occupee}
          className="w-full max-w-[85rem] min-w-0 px-4 py-5 outline-none md:px-8 md:py-6"
        >
          {avant}
          <div className="mb-5 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-balance break-words">{titre}</h1>
              {sousTitre && <div className="text-second">{sousTitre}</div>}
            </div>
            {action}
          </div>
          <div className="space-y-5">{children}</div>
        </main>
      </div>
    </div>
  )
}

export function Chargement() {
  const { commun } = useTextes()
  return (
    <p role="status" className="attente grid min-h-dvh place-items-center text-second">
      {commun.chargement}
    </p>
  )
}

/** Quand l'API ne répond pas au chargement d'une page. */
export function PageErreur() {
  const { commun, erreurs } = useTextes()
  return (
    <PageSimple titre={commun.pageIndisponible}>
      <Alerte>{erreurs.indisponible}</Alerte>
      <Bouton onClick={() => window.location.reload()}>{commun.reessayer}</Bouton>
    </PageSimple>
  )
}

/** Adresse hors de son menu : l'API garde son propre contrôle (R2). */
export function PageInterdite({ moi }: { moi: Moi }) {
  const { acces } = useTextes()
  return (
    <PageConnectee moi={moi} titre={acces.titre}>
      <p>{acces.message}</p>
    </PageConnectee>
  )
}
