import { CircleAlert, Eye, EyeOff, LogOut } from 'lucide-react'
import { type ComponentProps, type InvalidEvent, type ReactNode, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { appeler, client, type CodeSociete } from './api.ts'
import { useTextes } from './langue.ts'
import type { CleErreur } from './textes/fr.ts'
import { useEnvoi } from './useEnvoi.ts'

export const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action'

const TAILLE = 'min-h-11 justify-center px-4 text-center md:pointer-fine:min-h-10'
const GENRES = {
  principal: `${TAILLE} border border-action bg-action text-white hover:border-action-fort hover:bg-action-fort active:bg-nuit`,
  secondaire: `${TAILLE} border border-contour bg-white hover:bg-survol active:bg-bord`,
  danger: `${TAILLE} border border-bloque bg-white text-bloque hover:bg-bloque-pale active:bg-bord`,
  icone: 'size-11 shrink-0 justify-center text-second hover:bg-survol hover:text-encre md:pointer-fine:size-10',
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
      className={`inline-flex min-h-11 items-center gap-1 rounded-sm font-medium text-action hover:text-action-fort hover:underline hover:underline-offset-4 md:pointer-fine:min-h-8 ${FOCUS} ${className}`}
      {...reste}
    />
  )
}

function messageInvalide({ validity }: HTMLInputElement): CleErreur {
  if (validity.valueMissing) return 'champObligatoire'
  if (validity.typeMismatch) return 'emailIncomplet'
  return 'champInvalide'
}

export function Champ({
  libelle,
  aide,
  id,
  type,
  className = '',
  ...reste
}: ComponentProps<'input'> & { libelle: string; id: string; aide?: string }) {
  const { commun, erreurs } = useTextes()
  const [invalide, setInvalide] = useState<CleErreur>()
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
          aria-invalid={invalide !== undefined}
          aria-describedby={[invalide && `${id}-erreur`, aide && `${id}-aide`].filter(Boolean).join(' ') || undefined}
          onInvalid={signaler}
          onInput={() => setInvalide(undefined)}
          {...(secret && { spellCheck: false, autoCapitalize: 'none', autoCorrect: 'off' })}
          className={`block min-h-11 w-full rounded-md border border-contour bg-white px-3 text-base read-only:bg-fond aria-[invalid=true]:border-bloque aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-bloque md:text-[15px] ${secret ? 'pr-12' : ''} ${FOCUS} ${className}`}
          {...reste}
        />
        {secret && (
          <button
            type="button"
            aria-label={commun.afficher(libelle)}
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
        {invalide && erreurs[invalide]}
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
    <label className="flex min-h-11 w-fit items-center gap-2.5 pr-3 md:pointer-fine:min-h-9">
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
  const { commun } = useTextes()
  const [resultat, setResultat] = useState<'copie' | 'echec'>()

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte)
      setResultat('copie')
    } catch {
      setResultat('echec')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Bouton genre="secondaire" onClick={copier}>
        {libelle}
      </Bouton>
      <p role="status" className="text-second">
        {resultat === 'copie' && copie}
        {resultat === 'echec' && commun.copieImpossible}
      </p>
    </div>
  )
}

/** compact : l'icône seule, dans le menu. */
export function BoutonDeconnexion({ compact = false }: { compact?: boolean }) {
  const naviguer = useNavigate()
  const { commun } = useTextes()
  const { enCours, erreur, envoyer } = useEnvoi()

  const deconnecter = () =>
    envoyer(async () => {
      const { statut } = await appeler(client.POST('/deconnexion'))
      if (statut !== 204 && statut !== 401) return 'indisponible'
      await naviguer('/connexion')
    })

  return (
    <>
      <Bouton
        genre={compact ? 'icone' : 'secondaire'}
        enCours={enCours}
        onClick={deconnecter}
        title={compact ? commun.seDeconnecter : undefined}
      >
        {compact ? !enCours && <LogOut aria-hidden size={18} /> : null}
        <span className={compact ? 'sr-only' : ''}>{commun.seDeconnecter}</span>
      </Bouton>
      {erreur && (
        <div className="basis-full">
          <Alerte>{erreur}</Alerte>
        </div>
      )}
    </>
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
