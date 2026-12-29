import { type ReactNode, useState } from 'react'
import { type CodeSociete, type Compte, SOCIETES } from '../api.ts'
import { Case, Champ, Section } from '../composants.tsx'

export const AUCUNE_SOCIETE = 'Choisissez au moins une société.'

/** Champs communs à la création et à la fiche ; children : les boutons, à la fin. */
export default function ChampsCompte({ compte, children }: { compte?: Compte; children: ReactNode }) {
  const [administrateur, setAdministrateur] = useState(compte?.administrateur ?? false)
  const [sensible, setSensible] = useState(compte?.sensible ?? false)

  return (
    <>
      <Section titre="Identité" aide="L’e-mail sert à se connecter.">
        <Champ id="nom" libelle="Nom" defaultValue={compte?.nom} autoComplete="off" maxLength={120} required />
        <Champ
          id="email"
          libelle="E-mail"
          type="email"
          defaultValue={compte?.email}
          autoComplete="off"
          spellCheck={false}
          maxLength={254}
          required
        />
      </Section>
      <Section titre="Sociétés et droits" aide="Une personne peut travailler pour les deux sociétés.">
        <fieldset>
          <legend className="font-medium">Sociétés</legend>
          {Object.entries(SOCIETES).map(([code, nom]) => (
            <Case
              key={code}
              libelle={nom}
              name="societes"
              value={code}
              defaultChecked={compte?.societes.includes(code as CodeSociete)}
            />
          ))}
        </fieldset>
        <fieldset>
          <legend className="font-medium">Droits</legend>
          <Case
            libelle="Administrateur"
            name="administrateur"
            checked={administrateur}
            onChange={(e) => setAdministrateur(e.target.checked)}
          />
          <Case
            libelle="Compte sensible"
            name="sensible"
            checked={sensible || administrateur}
            disabled={administrateur}
            onChange={(e) => setSensible(e.target.checked)}
            aria-describedby="sensible-aide"
          />
          <p id="sensible-aide" className="text-sm text-second">
            Un compte sensible donne un code de son téléphone à chaque connexion. C’est toujours le cas
            d’un administrateur.
          </p>
        </fieldset>
        {children}
      </Section>
    </>
  )
}
