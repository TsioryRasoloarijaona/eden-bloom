import { type FormEvent, useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import { appeler, client } from '../api.ts'
import { PageSimple } from '../cadre.tsx'
import type { chargerCode } from '../chargements.ts'
import {
  Alerte,
  Bouton,
  BoutonCopier,
  BoutonDeconnexion,
  Champ,
  Lien,
} from '../composants.tsx'
import { useTextes } from '../langue.ts'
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
  const { code: t } = useTextes()
  const [secours, setSecours] = useState(false)
  const { enCours, erreur, envoyer } = useEnvoi()

  function verifier(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const code = lireCode(evenement)
    void envoyer(async () => {
      const { statut } = await appeler(client.POST('/connexion/code', { body: { code } }))
      if (statut === 200) return naviguer('/')
      if (statut === 429) return 'tropDEssais'
      return statut === 400 || statut === 401 ? 'codeRefuse' : 'indisponible'
    })
  }

  return (
    <PageSimple titre={secours ? t.titreSecours : t.titre}>
      <form onSubmit={verifier} className="space-y-5">
        <Alerte>{erreur}</Alerte>
        <Champ
          key={String(secours)}
          id="code"
          libelle={secours ? t.libelleSecours : t.libelle}
          aide={secours ? t.aideSecours : t.aide}
          inputMode={secours ? 'text' : 'numeric'}
          autoComplete={secours ? 'off' : 'one-time-code'}
          spellCheck={false}
          className="text-lg tracking-widest tabular-nums md:text-lg"
          required
        />
        <Bouton type="submit" enCours={enCours} className="w-full">
          {t.verifier}
        </Bouton>
      </form>
      <Bouton genre="secondaire" onClick={() => setSecours(!secours)} className="w-full">
        {secours ? t.utiliserTelephone : t.utiliserSecours}
      </Bouton>
      <Lien to="/connexion">{t.revenir}</Lien>
    </PageSimple>
  )
}

function Configurer({ secret, uri, qr }: AConfigurer) {
  const naviguer = useNavigate()
  const { code: t } = useTextes()
  const [codesSecours, setCodesSecours] = useState<string[]>()
  const { enCours, erreur, envoyer } = useEnvoi()

  function confirmer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const code = lireCode(evenement)
    void envoyer(async () => {
      const { statut, data } = await appeler(client.POST('/moi/code/confirmer', { body: { code } }))
      if (data) return setCodesSecours(data.codesSecours)
      if (statut === 401) return naviguer('/connexion')
      if (statut === 429) return 'tropDEssais'
      return statut === 400 ? 'codeIncorrect' : 'indisponible'
    })
  }

  if (codesSecours) {
    return (
      <PageSimple titre={t.vosCodes}>
        <p role="status">{t.notez}</p>
        <ul
          className="grid grid-cols-2 gap-x-6 gap-y-2.5 rounded-md border border-bord bg-fond p-4 font-medium tracking-wide tabular-nums"
          translate="no"
        >
          {codesSecours.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
        <Bouton onClick={() => naviguer('/')} className="w-full">
          {t.note}
        </Bouton>
      </PageSimple>
    )
  }

  return (
    <PageSimple titre={t.proteger}>
      <p>{t.scannez}</p>
      <img src={qr} alt={t.qr} width={224} height={224} className="rounded-md border border-bord" />
      {/* Sur le téléphone même, on ne peut pas scanner son propre écran. */}
      <a
        href={uri}
        className="inline-flex min-h-11 items-center rounded-sm font-medium text-action underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action pointer-fine:hidden"
      >
        {t.ouvrirApplication}
      </a>
      <div className="space-y-3">
        <p className="text-sm text-second">{t.sansAppareilPhoto}</p>
        <p className="font-medium tracking-wide break-words tabular-nums" translate="no">
          {secret.match(/.{1,4}/g)?.join(' ')}
        </p>
        <BoutonCopier texte={secret} libelle={t.copierCle} copie={t.cleCopiee} />
      </div>
      <form onSubmit={confirmer} className="space-y-5">
        <Alerte>{erreur}</Alerte>
        <Champ
          id="code"
          libelle={t.libelleApplication}
          inputMode="numeric"
          autoComplete="one-time-code"
          spellCheck={false}
          className="text-lg tracking-widest tabular-nums md:text-lg"
          required
        />
        <Bouton type="submit" enCours={enCours} className="w-full">
          {t.activer}
        </Bouton>
      </form>
      <BoutonDeconnexion />
    </PageSimple>
  )
}
