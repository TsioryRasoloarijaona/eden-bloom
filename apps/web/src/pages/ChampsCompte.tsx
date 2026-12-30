import { useState } from 'react'
import { type CodeSociete, type Compte, type Role, ROLES, type RoleDansSociete, SOCIETES } from '../api.ts'
import { Case, Champ, Section } from '../composants.tsx'
import { useTextes } from '../langue.ts'
import { rendSensible } from './lireCompte.ts'

const CODES = Object.keys(SOCIETES) as CodeSociete[]

/** Champs communs à la création et à la fiche. */
export default function ChampsCompte({ compte }: { compte?: Compte }) {
  const { commun, compte: t, roles: nomsRoles } = useTextes()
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
      <Section titre={t.identite} aide={t.identiteAide}>
        <Champ id="nom" libelle={t.nom} defaultValue={compte?.nom} autoComplete="off" maxLength={120} required />
        <Champ
          id="email"
          libelle={t.email}
          type="email"
          defaultValue={compte?.email}
          autoComplete="off"
          spellCheck={false}
          maxLength={254}
          required
        />
      </Section>
      <Section titre={t.societesEtRoles} aide={t.societesEtRolesAide}>
        <fieldset>
          <legend className="font-medium">{t.societes}</legend>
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
                  <legend className="float-left w-full text-sm text-second">{t.rolesDe(SOCIETES[code])}</legend>
                  <div className="clear-both grid grid-cols-2">
                    {ROLES[code].map((role) => (
                      <Case
                        key={role}
                        libelle={nomsRoles[role]}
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
                      {t.sansDirection}
                    </p>
                  )}
                </fieldset>
              )}
            </div>
          ))}
        </fieldset>
        <fieldset>
          <legend className="font-medium">{t.lesDeux}</legend>
          <Case
            libelle={nomsRoles.direction}
            name="direction"
            checked={direction}
            disabled={qualite && !direction}
            onChange={(e) => cocherDirection(e.target.checked)}
            aria-describedby="direction-aide"
          />
          <p id="direction-aide" className="text-sm text-second">
            {t.directionAide} {qualite && t.sansQualite}
          </p>
        </fieldset>
        <fieldset>
          <legend className="font-medium">{t.droits}</legend>
          <Case
            libelle={commun.administrateur}
            name="administrateur"
            checked={administrateur}
            onChange={(e) => setAdministrateur(e.target.checked)}
          />
          <Case
            libelle={commun.compteSensible}
            name="sensible"
            checked={sensible || sensibleImpose}
            disabled={sensibleImpose}
            onChange={(e) => setSensible(e.target.checked)}
            aria-describedby="sensible-aide"
          />
          <p id="sensible-aide" className="text-sm text-second">
            {t.sensibleAide}
          </p>
        </fieldset>
      </Section>
    </>
  )
}
