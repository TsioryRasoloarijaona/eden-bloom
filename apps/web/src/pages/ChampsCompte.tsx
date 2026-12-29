import { useState } from 'react'
import { type CodeSociete, type Compte, NOMS_ROLES, type Role, ROLES, type RoleDansSociete, SOCIETES } from '../api.ts'
import { Case, Champ, Section } from '../composants.tsx'
import { rendSensible } from './lireCompte.ts'

export const AUCUNE_SOCIETE = 'Choisissez au moins une société.'

const CODES = Object.keys(SOCIETES) as CodeSociete[]

/** Champs communs à la création et à la fiche. */
export default function ChampsCompte({ compte }: { compte?: Compte }) {
  const [administrateur, setAdministrateur] = useState(compte?.administrateur ?? false)
  const [sensible, setSensible] = useState(compte?.sensible ?? false)
  const [societes, setSocietes] = useState<CodeSociete[]>(compte?.societes ?? [])
  const [roles, setRoles] = useState<RoleDansSociete[]>(compte?.roles ?? [])
  const sensibleImpose = administrateur || rendSensible(roles)
  const direction = roles.some(({ role }) => role === 'direction')
  const qualite = roles.some(({ role }) => role === 'qualite')

  function cocherSociete(code: CodeSociete, coche: boolean) {
    setSocietes(coche ? [...societes, code] : societes.filter((s) => s !== code))
    // Ses rôles partent avec elle, et la direction, qui exige les deux sociétés.
    if (!coche) setRoles(roles.filter((r) => r.societe !== code && r.role !== 'direction'))
  }

  function cocherRole(societe: CodeSociete, role: Role, coche: boolean) {
    setRoles(
      coche ? [...roles, { societe, role }] : roles.filter((r) => r.societe !== societe || r.role !== role),
    )
  }

  function cocherDirection(coche: boolean) {
    const autres = roles.filter(({ role }) => role !== 'direction')
    if (!coche) return setRoles(autres)
    setSocietes(CODES)
    setRoles([...autres, ...CODES.map((societe) => ({ societe, role: 'direction' as const }))])
  }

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
      <Section
        titre="Sociétés et rôles"
        aide="Une personne peut travailler pour les deux sociétés, avec plusieurs rôles dans chacune."
      >
        <fieldset>
          <legend className="font-medium">Sociétés</legend>
          {CODES.map((code) => (
            <div key={code}>
              <Case
                libelle={SOCIETES[code]}
                name="societes"
                value={code}
                checked={societes.includes(code)}
                onChange={(e) => cocherSociete(code, e.target.checked)}
              />
              {societes.includes(code) && (
                <fieldset className="mb-3 ml-2 border-l border-bord pl-5">
                  <legend className="float-left w-full text-sm text-second">Rôles {SOCIETES[code]}</legend>
                  <div className="clear-both grid grid-cols-2">
                    {ROLES[code].map((role) => (
                      <Case
                        key={role}
                        libelle={NOMS_ROLES[role]}
                        name={`roles-${code}`}
                        value={role}
                        checked={roles.some((r) => r.societe === code && r.role === role)}
                        // Déjà cochée, elle doit pouvoir se décocher.
                        disabled={role === 'qualite' && direction && !qualite}
                        aria-describedby={role === 'qualite' && direction ? 'qualite-aide' : undefined}
                        onChange={(e) => cocherRole(code, role, e.target.checked)}
                      />
                    ))}
                  </div>
                  {code === 'EB' && direction && (
                    <p id="qualite-aide" className="text-sm text-second">
                      « Qualité » ne se cumule pas avec « Direction ».
                    </p>
                  )}
                </fieldset>
              )}
            </div>
          ))}
        </fieldset>
        <fieldset>
          <legend className="font-medium">Les deux sociétés</legend>
          <Case
            libelle={NOMS_ROLES.direction}
            name="direction"
            checked={direction}
            disabled={qualite && !direction}
            onChange={(e) => cocherDirection(e.target.checked)}
            aria-describedby="direction-aide"
          />
          <p id="direction-aide" className="text-sm text-second">
            Lit tout dans les deux sociétés, sans rien modifier.
            {qualite && ' Ne se cumule pas avec « Qualité ».'}
          </p>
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
            checked={sensible || sensibleImpose}
            disabled={sensibleImpose}
            onChange={(e) => setSensible(e.target.checked)}
            aria-describedby="sensible-aide"
          />
          <p id="sensible-aide" className="text-sm text-second">
            Un compte sensible donne un code de son téléphone à chaque connexion. C’est toujours le cas
            d’un administrateur, de la finance et de la direction.
          </p>
        </fieldset>
      </Section>
    </>
  )
}
