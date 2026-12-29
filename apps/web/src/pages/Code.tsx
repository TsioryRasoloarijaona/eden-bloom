import { type FormEvent, useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import { appeler, client, INDISPONIBLE, TROP_D_ESSAIS } from '../api.ts'
import type { chargerCode } from '../chargements.ts'
import {
  Alerte,
  Bouton,
  BoutonCopier,
  BoutonDeconnexion,
  Champ,
  Lien,
  PageSimple,
} from '../composants.tsx'
import { useEnvoi } from '../useEnvoi.ts'

type AConfigurer = NonNullable<Awaited<ReturnType<typeof chargerCode>>['aConfigurer']>

const lireCode = (evenement: FormEvent<HTMLFormElement>) =>
  String(new FormData(evenement.currentTarget).get('code')).trim()

/** Donner le code du téléphone, ou le configurer la première fois. */
export default function Code() {
  const { aConfigurer } = useLoaderData<typeof chargerCode>()
  return aConfigurer ? <Configurer {...aConfigurer} /> : <Donner />
}

function Donner() {
  const naviguer = useNavigate()
  const [secours, setSecours] = useState(false)
  const { enCours, erreur, envoyer } = useEnvoi()

  function verifier(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const code = lireCode(evenement)
    void envoyer(async () => {
      const { statut } = await appeler(client.POST('/connexion/code', { body: { code } }))
      if (statut === 200) return naviguer('/')
      if (statut === 429) return TROP_D_ESSAIS
      return statut === 400 || statut === 401
        ? 'Code refusé. Essayez le code suivant ; après 10 minutes, reprenez la connexion.'
        : INDISPONIBLE
    })
  }

  return (
    <PageSimple titre={secours ? 'Code de secours' : 'Code du téléphone'}>
      <form onSubmit={verifier} className="space-y-5">
        <Alerte>{erreur}</Alerte>
        <Champ
          key={String(secours)}
          id="code"
          libelle={secours ? 'Un de vos dix codes de secours' : 'Code à 6 chiffres'}
          aide={
            secours
              ? 'Chaque code de secours ne sert qu’une fois.'
              : 'Il s’affiche dans votre application d’authentification.'
          }
          inputMode={secours ? 'text' : 'numeric'}
          autoComplete={secours ? 'off' : 'one-time-code'}
          spellCheck={false}
          className="text-lg tracking-widest tabular-nums md:text-lg"
          required
        />
        <Bouton type="submit" enCours={enCours} className="w-full">
          Vérifier
        </Bouton>
      </form>
      <Bouton genre="secondaire" onClick={() => setSecours(!secours)} className="w-full">
        {secours ? 'Utiliser mon téléphone' : 'Utiliser un code de secours'}
      </Bouton>
      <Lien to="/connexion">Revenir à la connexion</Lien>
    </PageSimple>
  )
}

function Configurer({ secret, uri, qr }: AConfigurer) {
  const naviguer = useNavigate()
  const [codesSecours, setCodesSecours] = useState<string[]>()
  const { enCours, erreur, envoyer } = useEnvoi()

  function confirmer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const code = lireCode(evenement)
    void envoyer(async () => {
      const { statut, data } = await appeler(client.POST('/moi/code/confirmer', { body: { code } }))
      if (data) return setCodesSecours(data.codesSecours)
      if (statut === 401) return naviguer('/connexion')
      if (statut === 429) return TROP_D_ESSAIS
      return statut === 400 ? 'Code incorrect. Essayez le code suivant.' : INDISPONIBLE
    })
  }

  if (codesSecours) {
    return (
      <PageSimple titre="Vos codes de secours">
        <p role="status">
          Notez ces dix codes et gardez-les en lieu sûr. Ils remplacent votre téléphone si vous le
          perdez, une fois chacun. Ils ne seront plus jamais affichés.
        </p>
        <ul
          className="grid grid-cols-2 gap-x-6 gap-y-2.5 rounded-md border border-bord bg-fond p-4 font-medium tracking-wide tabular-nums"
          translate="no"
        >
          {codesSecours.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
        <Bouton onClick={() => naviguer('/')} className="w-full">
          J’ai noté mes codes
        </Bouton>
      </PageSimple>
    )
  }

  return (
    <PageSimple titre="Protéger votre compte">
      <p>
        Votre compte demande un code en plus du mot de passe. Scannez cette image avec une
        application d’authentification, par exemple Google Authenticator.
      </p>
      <img src={qr} alt="QR code à scanner" width={224} height={224} className="rounded-md border border-bord" />
      {/* Sur le téléphone même, on ne peut pas scanner son propre écran. */}
      <a
        href={uri}
        className="inline-flex min-h-11 items-center rounded-sm font-medium text-action underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action pointer-fine:hidden"
      >
        Ouvrir mon application de codes
      </a>
      <div className="space-y-3">
        <p className="text-sm text-second">Sans appareil photo, saisissez cette clé&nbsp;:</p>
        <p className="font-medium tracking-wide break-words tabular-nums" translate="no">
          {secret.match(/.{1,4}/g)?.join(' ')}
        </p>
        <BoutonCopier texte={secret} libelle="Copier la clé" copie="Clé copiée." />
      </div>
      <form onSubmit={confirmer} className="space-y-5">
        <Alerte>{erreur}</Alerte>
        <Champ
          id="code"
          libelle="Code à 6 chiffres affiché par l’application"
          inputMode="numeric"
          autoComplete="one-time-code"
          spellCheck={false}
          className="text-lg tracking-widest tabular-nums md:text-lg"
          required
        />
        <Bouton type="submit" enCours={enCours} className="w-full">
          Activer le code
        </Bouton>
      </form>
      <BoutonDeconnexion />
    </PageSimple>
  )
}
