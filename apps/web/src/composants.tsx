import { type ComponentProps, type ReactNode, useState } from 'react'
import { Link, Outlet, useNavigate, useNavigation } from 'react-router'
import { appeler, client, INDISPONIBLE, type Moi, SOCIETES } from './api.ts'
import { useEnvoi } from './useEnvoi.ts'

export const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marque'

const GENRES = {
  principal: 'bg-marque text-white hover:bg-marque-fonce',
  secondaire: 'border border-stone-400 bg-white text-stone-900 hover:bg-stone-100',
  danger: 'border border-red-700 bg-white text-red-800 hover:bg-red-50',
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
      className={`min-h-11 touch-manipulation rounded-md px-5 py-2 font-medium aria-busy:cursor-progress aria-disabled:opacity-60 ${GENRES[genre]} ${FOCUS} ${className}`}
      {...reste}
    >
      {enCours && (
        <span
          data-attente
          aria-hidden="true"
          className="mr-2 inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent align-[-2px] motion-reduce:animate-none"
        />
      )}
      {children}
    </button>
  )
}

export function Lien({ className = '', ...reste }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={`inline-flex min-h-11 items-center rounded-sm font-medium text-marque underline underline-offset-4 hover:text-marque-fonce ${FOCUS} ${className}`}
      {...reste}
    />
  )
}

export function Champ({ libelle, aide, id, ...reste }: ComponentProps<'input'> & { libelle: string; id: string; aide?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-medium">
        {libelle}
      </label>
      <input
        id={id}
        name={id}
        aria-describedby={aide && `${id}-aide`}
        className={`block min-h-11 w-full rounded-md border border-stone-400 bg-white px-3 text-base ${FOCUS}`}
        {...reste}
      />
      {aide && (
        <p id={`${id}-aide`} className="text-sm text-stone-600">
          {aide}
        </p>
      )}
    </div>
  )
}

export function Case({ libelle, ...reste }: ComponentProps<'input'> & { libelle: string }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" className={`size-5 shrink-0 accent-marque ${FOCUS}`} {...reste} />
      {libelle}
    </label>
  )
}

export function Alerte({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="border-l-4 border-red-700 bg-red-50 px-4 py-3 text-red-900">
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
    <div className="space-y-2">
      <Bouton genre="secondaire" onClick={copier}>
        {libelle}
      </Bouton>
      <p role="status">{resultat}</p>
    </div>
  )
}

export function BoutonDeconnexion() {
  const naviguer = useNavigate()
  const { enCours, erreur, envoyer } = useEnvoi()

  const deconnecter = () =>
    envoyer(async () => {
      const { statut } = await appeler(client.POST('/deconnexion'))
      if (statut !== 204 && statut !== 401) return INDISPONIBLE
      await naviguer('/connexion')
    })

  return (
    <div className="space-y-2">
      <Bouton genre="secondaire" enCours={enCours} onClick={deconnecter}>
        Se déconnecter
      </Bouton>
      <Alerte>{erreur}</Alerte>
    </div>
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
          className="attente fixed inset-x-0 top-0 z-10 bg-marque py-1 text-center font-medium text-white"
        >
          Chargement…
        </p>
      )}
    </>
  )
}

/** Pages hors session : une colonne étroite. */
export function PageSimple({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 px-5 py-10 sm:py-20">
      <p className="font-medium text-marque" translate="no">
        ERP Eden Bloom × Veggie X
      </p>
      <h1 className="text-2xl font-semibold text-balance">{titre}</h1>
      {children}
    </main>
  )
}

/** Pages de travail : personne connectée, société active, navigation. */
export function PageConnectee({ moi, titre, children }: { moi: Moi; titre: string; children: ReactNode }) {
  const occupee = useNavigation().state !== 'idle'

  return (
    <div className="min-h-dvh">
      <header className="border-b border-stone-300 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <nav aria-label="Principale" className="flex gap-5">
            <Lien to="/">Accueil</Lien>
            {moi.administrateur && <Lien to="/utilisateurs">Utilisateurs</Lien>}
          </nav>
          <div className="min-w-0 grow sm:text-right">
            <p className="truncate font-medium">{moi.nom}</p>
            {moi.societeActive && (
              <p className="text-sm text-stone-600" translate="no">
                {SOCIETES[moi.societeActive]}
              </p>
            )}
          </div>
          <BoutonDeconnexion />
        </div>
      </header>
      <main aria-busy={occupee} className="mx-auto max-w-4xl space-y-6 px-5 py-8">
        <h1 className="text-2xl font-semibold text-balance break-words">{titre}</h1>
        {children}
      </main>
    </div>
  )
}

export function Chargement() {
  return (
    <p role="status" className="grid min-h-dvh place-items-center text-lg">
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
