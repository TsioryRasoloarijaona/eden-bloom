import { menusDe } from './menus.js';

type Role = Parameters<typeof menusDe>[0][number];

const TOUS = [
  'dossiers',
  'clients',
  'commandes',
  'achats',
  'stocks',
  'qualite',
  'export',
  'import',
  'transport',
  'finance',
  'pilotage',
];
const DIRECTION: Role[] = [
  { societe: 'EB', role: 'direction' },
  { societe: 'VX', role: 'direction' },
];

// Le tableau « Qui voit quel menu », lu par rôle.
const TABLEAU: [Role['societe'], Role['role'], string[]][] = [
  ['EB', 'achats', ['dossiers', 'commandes', 'achats']],
  ['EB', 'station', ['dossiers', 'stocks', 'qualite']],
  ['EB', 'qualite', ['dossiers', 'stocks', 'qualite']],
  ['EB', 'logistique', ['dossiers', 'stocks', 'export', 'transport']],
  ['EB', 'finance', ['dossiers', 'achats', 'finance']],
  ['VX', 'commercial', ['dossiers', 'clients', 'commandes', 'transport']],
  ['VX', 'logistique', ['dossiers', 'commandes', 'import', 'transport']],
  ['VX', 'finance', ['dossiers', 'clients', 'commandes', 'finance']],
];

describe('menusDe', () => {
  it.each(TABLEAU)('R1 - %s %s : %j', (societe, role, menus) => {
    expect(menusDe([{ societe, role }], societe)).toEqual(menus);
  });

  it.each(TABLEAU)(
    'R1 - %s %s ne donne aucun menu dans l’autre société',
    (societe, role) => {
      const autre = societe === 'EB' ? 'VX' : 'EB';
      expect(menusDe([{ societe, role }], autre)).toEqual([]);
    },
  );

  it.each(['EB', 'VX'] as const)(
    'R1 - la direction voit tous les menus métier depuis %s',
    (societe) => {
      expect(menusDe(DIRECTION, societe)).toEqual(TOUS);
      expect(menusDe(DIRECTION.toReversed(), societe)).toEqual(TOUS);
    },
  );

  it('R1 - la direction et un autre rôle : tous les menus, sans doublon', () => {
    const roles: Role[] = [{ societe: 'EB', role: 'finance' }, ...DIRECTION];
    expect(menusDe(roles, 'EB')).toEqual(TOUS);
  });

  it.each(['EB', 'VX'] as const)(
    'R1 - la direction dans %s seulement ne donne aucun menu',
    (societe) => {
      const seule: Role[] = [{ societe, role: 'direction' }];
      expect(menusDe(seule, 'EB')).toEqual([]);
      expect(menusDe(seule, 'VX')).toEqual([]);
    },
  );

  it('R1 - une direction incomplète n’enlève rien aux autres rôles', () => {
    const roles: Role[] = [
      { societe: 'EB', role: 'direction' },
      { societe: 'EB', role: 'achats' },
    ];
    expect(menusDe(roles, 'EB')).toEqual(['dossiers', 'commandes', 'achats']);
  });

  it.each<[Role['societe'], Role['role'][], string[]]>([
    [
      'EB',
      ['qualite', 'achats'],
      ['dossiers', 'commandes', 'achats', 'stocks', 'qualite'],
    ],
    [
      'EB',
      ['finance', 'logistique', 'station', 'qualite', 'achats'],
      [
        'dossiers',
        'commandes',
        'achats',
        'stocks',
        'qualite',
        'export',
        'transport',
        'finance',
      ],
    ],
    [
      'VX',
      ['logistique', 'finance', 'commercial'],
      ['dossiers', 'clients', 'commandes', 'import', 'transport', 'finance'],
    ],
  ])(
    'R1 - cumul dans %s de %j : ordre du tableau, sans doublon',
    (societe, noms, menus) => {
      const roles = noms.map((role): Role => ({ societe, role }));
      expect(menusDe(roles, societe)).toEqual(menus);
      expect(menusDe(roles.toReversed(), societe)).toEqual(menus);
    },
  );

  it('R1 - achats EB et commercial VX : jamais les menus de l’un chez l’autre', () => {
    const roles: Role[] = [
      { societe: 'EB', role: 'achats' },
      { societe: 'VX', role: 'commercial' },
    ];
    expect(menusDe(roles, 'EB')).toEqual(['dossiers', 'commandes', 'achats']);
    expect(menusDe(roles, 'VX')).toEqual([
      'dossiers',
      'clients',
      'commandes',
      'transport',
    ]);
  });

  it('R3 - sans rôle, aucun menu', () => {
    expect(menusDe([], 'EB')).toEqual([]);
    expect(menusDe([], 'VX')).toEqual([]);
  });
});
