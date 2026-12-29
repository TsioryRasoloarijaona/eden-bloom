import { droitsDe, DROITS_DE_LECTURE } from './droits.js';

type Role = Parameters<typeof droitsDe>[0][number];
type Droit = ReturnType<typeof droitsDe>[number];

const DIRECTION: Role[] = [
  { societe: 'EB', role: 'direction' },
  { societe: 'VX', role: 'direction' },
];
const TOUT_LIRE: Droit[] = [
  'prix-client',
  'prix-intersocietes',
  'prix-producteur',
  'vue-consolidee',
];

// Le tableau « Qui voit quel prix », plus R12.
const TABLEAU: [Role['societe'], Role['role'], Droit[]][] = [
  ['EB', 'achats', ['prix-producteur']],
  ['EB', 'finance', ['prix-intersocietes', 'prix-producteur']],
  ['EB', 'logistique', ['prix-intersocietes']],
  ['EB', 'station', []],
  ['EB', 'qualite', ['liberer-lot']],
  ['VX', 'commercial', ['prix-client', 'prix-intersocietes']],
  ['VX', 'finance', ['prix-client', 'prix-intersocietes']],
  ['VX', 'logistique', []],
];

describe('droitsDe', () => {
  it.each(TABLEAU)('R6, R12 - %s %s : %j', (societe, role, droits) => {
    expect(droitsDe([{ societe, role }], societe)).toEqual(droits);
  });

  it.each(TABLEAU)(
    'R1 - %s %s ne donne rien dans l’autre société',
    (societe, role) => {
      const autre = societe === 'EB' ? 'VX' : 'EB';
      expect(droitsDe([{ societe, role }], autre)).toEqual([]);
    },
  );

  it.each(['EB', 'VX'] as const)(
    'R3, R6 - la direction voit tout depuis %s, sans libérer de lot',
    (societe) => {
      expect(droitsDe(DIRECTION, societe)).toEqual(TOUT_LIRE);
    },
  );

  it('R3 - la direction n’a que des droits de lecture', () => {
    const lecture: Droit[] = [...DROITS_DE_LECTURE];
    expect(lecture).toEqual(expect.arrayContaining(droitsDe(DIRECTION, 'EB')));
    expect(lecture).not.toContain('liberer-lot');
  });

  it.each(['EB', 'VX'] as const)(
    'R3 - la direction dans %s seulement ne donne aucun droit',
    (societe) => {
      const seule: Role[] = [{ societe, role: 'direction' }];
      expect(droitsDe(seule, 'EB')).toEqual([]);
      expect(droitsDe(seule, 'VX')).toEqual([]);
    },
  );

  it('R3 - une direction incomplète n’enlève rien aux autres rôles', () => {
    const roles: Role[] = [
      { societe: 'EB', role: 'direction' },
      { societe: 'EB', role: 'achats' },
    ];
    expect(droitsDe(roles, 'EB')).toEqual(['prix-producteur']);
  });

  it('R4 - aucun rôle, aucun droit', () => {
    expect(droitsDe([], 'EB')).toEqual([]);
    expect(droitsDe([], 'VX')).toEqual([]);
  });

  it('R1 - les rôles d’une société s’additionnent, triés et sans doublon', () => {
    const roles: Role[] = [
      { societe: 'EB', role: 'qualite' },
      { societe: 'EB', role: 'logistique' },
      { societe: 'EB', role: 'finance' },
      { societe: 'EB', role: 'achats' },
    ];
    const attendus = ['liberer-lot', 'prix-intersocietes', 'prix-producteur'];
    expect(droitsDe(roles, 'EB')).toEqual(attendus);
    expect(droitsDe(roles.toReversed(), 'EB')).toEqual(attendus);
  });

  it('R1 - achats EB et commercial VX : jamais les droits de l’un chez l’autre', () => {
    const roles: Role[] = [
      { societe: 'EB', role: 'achats' },
      { societe: 'VX', role: 'commercial' },
    ];
    expect(droitsDe(roles, 'EB')).toEqual(['prix-producteur']);
    expect(droitsDe(roles, 'VX')).toEqual([
      'prix-client',
      'prix-intersocietes',
    ]);
  });
});
