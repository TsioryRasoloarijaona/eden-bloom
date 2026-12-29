import {
  ChevronsUpDown,
  CircleAlert,
  Eye,
  EyeOff,
  House,
  LogOut,
  type LucideIcon,
  Menu,
  Users,
  X,
} from 'lucide-react'
import { type ComponentProps, type InvalidEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useNavigation } from 'react-router'
import { appeler, client, type CodeSociete, INDISPONIBLE, type Moi, PAYS, SOCIETES } from './api.ts'
import { Logo } from './Logo.tsx'
import { useEnvoi } from './useEnvoi.ts'

export const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action'

const TAILLE = 'min-h-11 justify-center px-4 text-center md:min-h-10'
const GENRES = {
  principal: `${TAILLE} border border-action bg-action text-white hover:border-action-fort hover:bg-action-fort active:bg-nuit`,
  secondaire: `${TAILLE} border border-contour bg-white hover:bg-survol active:bg-bord`,
  danger: `${TAILLE} border border-bloque bg-white text-bloque hover:bg-bloque-pale active:bg-bord`,
  icone: 'size-11 shrink-0 justify-center text-second hover:bg-survol hover:text-encre md:size-10',
  choix:
    'min-h-16 w-full border border-contour bg-white px-4 text-left hover:border-action hover:bg-action-pale active:bg-bord',
}

/**
 * enCours : c'est lui qu'on attend. occupe : un autre bouton de la page travaille.
 * Reste activable au clavier pendant l'envoi : le focus ne se perd pas.
 */
export function Bouton({
  genre = 'principal',
  enCours = false,
  occupe = enCours,
  className = '',
  children,
  ...reste
}: ComponentProps<'button'> & { genre?: keyof typeof GENRES; enCours?: boolean; occupe?: boolean }) {
  return (
    <button
      type="button"
      aria-disabled={occupe}
      aria-busy={enCours}
      className={`inline-flex touch-manipulation items-center gap-2 rounded-md font-medium transition-colors aria-busy:cursor-progress aria-disabled:opacity-60 ${GENRES[genre]} ${FOCUS} ${className}`}
      {...reste}
    >
      {enCours && (
        <span
          data-attente
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      )}
      {children}
    </button>
  )
}

export function Lien({ className = '', ...reste }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={`inline-flex min-h-11 items-center gap-1 rounded-sm font-medium text-action hover:text-action-fort hover:underline hover:underline-offset-4 md:min-h-8 ${FOCUS} ${className}`}
      {...reste}
    />
  )
}

function messageInvalide({ validity }: HTMLInputElement) {
  if (validity.valueMissing) return 'Ce champ est obligatoire.'
  if (validity.typeMismatch) return 'Écrivez un e-mail complet, comme nom@societe.com.'
  return 'Vérifiez ce champ.'
}

export function Champ({
  libelle,
  aide,
  id,
  type,
  className = '',
  ...reste
}: ComponentProps<'input'> & { libelle: string; id: string; aide?: string }) {
  const [invalide, setInvalide] = useState('')
  const [visible, setVisible] = useState(false)
  const secret = type === 'password'

  /** À la place de la bulle du navigateur ; comme elle, amène au premier champ en défaut. */
  function signaler(evenement: InvalidEvent<HTMLInputElement>) {
    evenement.preventDefault()
    const champ = evenement.currentTarget
    setInvalide(messageInvalide(champ))
    if (champ.form?.querySelector('input:invalid') === champ) champ.focus()
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-medium">
        {libelle}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={secret && visible ? 'text' : type}
          aria-invalid={invalide !== ''}
          aria-describedby={[invalide && `${id}-erreur`, aide && `${id}-aide`].filter(Boolean).join(' ') || undefined}
          onInvalid={signaler}
          onInput={() => setInvalide('')}
          {...(secret && { spellCheck: false, autoCapitalize: 'none', autoCorrect: 'off' })}
          className={`block min-h-11 w-full rounded-md border border-contour bg-white px-3 text-base read-only:bg-fond aria-[invalid=true]:border-bloque aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-bloque md:text-[15px] ${secret ? 'pr-12' : ''} ${FOCUS} ${className}`}
          {...reste}
        />
        {secret && (
          <button
            type="button"
            aria-label={`Afficher : ${libelle}`}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
            className={`absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-second hover:text-encre ${FOCUS}`}
          >
            {visible ? <EyeOff aria-hidden size={18} /> : <Eye aria-hidden size={18} />}
          </button>
        )}
      </div>
      {/* Toujours là : un lecteur d'écran n'annonce que ce qui change dans une zone présente. */}
      <p id={`${id}-erreur`} aria-live="polite" className="text-sm text-bloque empty:sr-only">
        {invalide}
      </p>
      {aide && (
        <p id={`${id}-aide`} className="text-sm text-second">
          {aide}
        </p>
      )}
    </div>
  )
}

export function Case({ libelle, ...reste }: ComponentProps<'input'> & { libelle: string }) {
  return (
    <label className="flex min-h-11 w-fit items-center gap-2.5 pr-3 md:min-h-9">
      <input type="checkbox" className={`size-4.5 shrink-0 accent-action ${FOCUS}`} {...reste} />
      {libelle}
    </label>
  )
}

export function Alerte({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="flex gap-2.5 rounded-md border border-bloque/35 bg-bloque-pale px-3.5 py-3 text-bloque">
      <CircleAlert aria-hidden size={18} className="mt-0.5 shrink-0" />
      <span className="min-w-0">{children}</span>
    </p>
  )
}

const TONS = { bon: 'before:bg-bon', surveiller: 'before:bg-surveiller', bloque: 'before:bg-bloque', neutre: 'before:bg-contour' }

/** Un point de couleur et le mot : la couleur n'est jamais seule. */
export function Etat({ ton, children }: { ton: keyof typeof TONS; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap before:size-2 before:rounded-full ${TONS[ton]}`}
    >
      {children}
    </span>
  )
}

export function Bloc({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-bord bg-white">{children}</div>
}

/** Une partie d'un bloc : ce que c'est à gauche, le contenu à droite. */
export function Section({ titre, aide, children }: { titre: string; aide?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-b border-bord p-4 last:border-b-0 md:p-6 lg:grid-cols-[15rem_minmax(0,28rem)]">
      <div>
        <h2 className="text-base font-semibold">{titre}</h2>
        {aide && <p className="mt-0.5 text-sm text-second">{aide}</p>}
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  )
}

/** Les boutons d'un formulaire en sections, alignés sur ses champs. */
export function PiedFormulaire({ erreur, children }: { erreur?: ReactNode; children: ReactNode }) {
  return (
    <div className="max-w-[48.5rem] space-y-4 px-4 py-4 md:px-6 lg:pl-[19rem]">
      <Alerte>{erreur}</Alerte>
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    </div>
  )
}

export function Succes({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="font-medium text-bon empty:sr-only">
      {children}
    </p>
  )
}

export function BoutonCopier({ texte, libelle, copie }: { texte: string; libelle: string; copie: string }) {
  const [resultat, setResultat] = useState('')

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte)
      setResultat(copie)
    } catch {
      setResultat('Copie impossible : sélectionnez le texte à la main.')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Bouton genre="secondaire" onClick={copier}>
        {libelle}
      </Bouton>
      <p role="status" className="text-second">
        {resultat}
      </p>
    </div>
  )
}

/** compact : l'icône seule, dans le menu. */
export function BoutonDeconnexion({ compact = false }: { compact?: boolean }) {
  const naviguer = useNavigate()
  const { enCours, erreur, envoyer } = useEnvoi()

  const deconnecter = () =>
    envoyer(async () => {
      const { statut } = await appeler(client.POST('/deconnexion'))
      if (statut !== 204 && statut !== 401) return INDISPONIBLE
      await naviguer('/connexion')
    })

  return (
    <>
      <Bouton
        genre={compact ? 'icone' : 'secondaire'}
        enCours={enCours}
        onClick={deconnecter}
        title={compact ? 'Se déconnecter' : undefined}
      >
        {compact ? !enCours && <LogOut aria-hidden size={18} /> : null}
        <span className={compact ? 'sr-only' : ''}>Se déconnecter</span>
      </Bouton>
      {erreur && (
        <div className="basis-full">
          <Alerte>{erreur}</Alerte>
        </div>
      )}
    </>
  )
}

/** Autour de toutes les pages : montre l'attente pendant qu'une autre se charge. */
export function Cadre() {
  const attente = useNavigation().state !== 'idle'
  return (
    <>
      <Outlet />
      {attente && (
        <p
          role="status"
          className="attente fixed inset-x-0 top-0 z-20 bg-nuit py-1 text-center text-sm font-medium text-white"
        >
          Chargement…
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
  useTitre(titre)
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-white md:grid-cols-[minmax(18rem,5fr)_7fr] md:grid-rows-1">
      <header className="bg-nuit px-5 py-4 text-white md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:justify-between md:p-10">
        <p className="flex items-center gap-3 font-semibold md:text-lg" translate="no">
          <Logo sombre className="h-6 md:h-9" />
          Eden Bloom × Veggie X
        </p>
        <p className="hidden max-w-[17em] text-[1.625rem] leading-snug font-medium tracking-tight text-balance md:block">
          Un dossier commun, de la commande au règlement.
        </p>
        <p className="hidden text-sm text-white/75 md:block">ERP réservé aux équipes des deux sociétés</p>
      </header>
      <main className="mx-auto w-full max-w-[26rem] space-y-6 px-5 py-9 md:my-auto">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{titre}</h1>
        {children}
      </main>
    </div>
  )
}

export function Sigle({ code }: { code: CodeSociete }) {
  return (
    <span
      aria-hidden="true"
      translate="no"
      className="grid size-8 shrink-0 place-items-center rounded-[5px] bg-encre text-[13px] font-semibold text-white"
    >
      {code}
    </span>
  )
}

function SocieteActive({ moi }: { moi: Moi }) {
  const code = moi.societeActive
  if (!code) return <span />
  const contenu = (
    <>
      <Sigle code={code} />
      <span className="min-w-0 grow leading-tight">
        <span className="block truncate font-semibold" translate="no">
          {SOCIETES[code]}
        </span>
        <span className="text-[13px] text-second">{PAYS[code]}</span>
      </span>
    </>
  )
  const forme = 'flex min-h-13 min-w-0 items-center gap-2.5 rounded-md lg:border lg:border-bord lg:p-2'
  if (moi.societes.length < 2) return <div className={forme}>{contenu}</div>
  return (
    <Link to="/societe" className={`${forme} hover:bg-survol ${FOCUS}`}>
      {contenu}
      <span className="sr-only">Changer de société</span>
      <ChevronsUpDown aria-hidden size={18} className="shrink-0 text-second" />
    </Link>
  )
}

function LienMenu({ to, icone: Icone, children }: { to: string; icone: LucideIcon; children: ReactNode }) {
  return (
    <li>
      <NavLink
        to={to}
        end={to === '/'}
        className={`flex min-h-11 items-center gap-2.5 rounded-md px-2.5 hover:bg-survol aria-[current=page]:bg-action-pale aria-[current=page]:font-semibold aria-[current=page]:text-action-fort lg:min-h-9.5 ${FOCUS}`}
      >
        <Icone aria-hidden size={18} strokeWidth={1.75} className="shrink-0" />
        {children}
      </NavLink>
    </li>
  )
}

/** Pages de travail : société active, menu, personne connectée. */
export function PageConnectee({
  moi,
  titre,
  avant,
  sousTitre,
  action,
  children,
}: {
  moi: Moi
  titre: string
  avant?: ReactNode
  sousTitre?: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  useTitre(titre)
  const occupee = useNavigation().state !== 'idle'
  const [ouvert, setOuvert] = useState(false)
  const contenu = useRef<HTMLElement>(null)
  // Sur téléphone et tablette, le menu se replie ; sur ordinateur, il est toujours là.
  const repli = ouvert ? '' : 'max-lg:hidden'
  const menu = useRef<HTMLButtonElement>(null)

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
        Aller au contenu
      </a>
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b border-bord bg-white px-4 py-1.5 md:px-8 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:items-stretch lg:gap-3.5 lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-3">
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
          <span className="sr-only">Menu</span>
        </Bouton>
        <nav id="menu" aria-label="Principale" className={`col-span-2 py-2 lg:py-0 ${repli}`}>
          <ul className="space-y-0.5">
            <LienMenu to="/" icone={House}>
              Accueil
            </LienMenu>
            {moi.administrateur && (
              <LienMenu to="/utilisateurs" icone={Users}>
                Utilisateurs
              </LienMenu>
            )}
          </ul>
        </nav>
        <div
          className={`col-span-2 flex flex-wrap items-center gap-2 border-t border-bord py-2 pl-2 lg:mt-auto lg:pb-0 ${repli}`}
        >
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate">{moi.nom}</p>
            {moi.administrateur && <p className="text-[13px] text-second">Administrateur</p>}
          </div>
          <BoutonDeconnexion compact />
        </div>
      </header>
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
  )
}

export function Chargement() {
  return (
    <p role="status" className="attente grid min-h-dvh place-items-center text-second">
      Chargement…
    </p>
  )
}

/** Quand l'API ne répond pas au chargement d'une page. */
export function PageErreur() {
  return (
    <PageSimple titre="Page indisponible">
      <Alerte>{INDISPONIBLE}</Alerte>
      <Bouton onClick={() => window.location.reload()}>Réessayer</Bouton>
    </PageSimple>
  )
}
