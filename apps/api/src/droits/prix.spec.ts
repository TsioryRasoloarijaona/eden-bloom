import { Prisma } from '../generated/prisma/client.js';
import type { droitsDe } from './droits.js';
import { champPermis, sansPrixInterdits } from './prix.js';

type Droit = ReturnType<typeof droitsDe>[number];

const REGLES = {
  prixProducteur: ['prix-producteur'],
  prixIntersocietes: ['prix-intersocietes'],
  prixClient: ['prix-client'],
  marge: ['prix-producteur', 'prix-client'],
} satisfies Record<string, Droit[]>;

const ligne = () => ({
  ref: 'BC-FICTIF-1',
  quantite: '23.500',
  prixProducteur: '0.4537',
  prixIntersocietes: '0.6212',
  prixClient: '1.0000',
  marge: '0.5463',
});

describe('sansPrixInterdits', () => {
  it.each<[string, Droit[], string[]]>([
    ['aucun droit', [], ['quantite', 'ref']],
    ['achats EB', ['prix-producteur'], ['prixProducteur', 'quantite', 'ref']],
    [
      'commercial VX',
      ['prix-client', 'prix-intersocietes'],
      ['prixClient', 'prixIntersocietes', 'quantite', 'ref'],
    ],
    [
      'droits sans rapport',
      ['liberer-lot', 'vue-consolidee'],
      ['quantite', 'ref'],
    ],
  ])('R7 - %s : le champ interdit est absent', (_cas, droits, champs) => {
    const vu = sansPrixInterdits(ligne(), REGLES, droits);
    expect(Object.keys(vu).toSorted()).toEqual(champs);
    // Les valeurs permises restent exactes.
    expect(ligne()).toMatchObject(vu);
  });

  it('R7 - la direction reçoit tout, sans changement', () => {
    const droits: Droit[] = [
      'prix-client',
      'prix-intersocietes',
      'prix-producteur',
      'vue-consolidee',
    ];
    expect(sansPrixInterdits(ligne(), REGLES, droits)).toStrictEqual(ligne());
  });

  it.each<[string, Droit[], boolean]>([
    ['le producteur seul', ['prix-producteur'], false],
    ['le client seul', ['prix-client'], false],
    ['les deux', ['prix-client', 'prix-producteur'], true],
  ])('R7 - la marge avec %s', (_cas, droits, visible) => {
    const vu = sansPrixInterdits(ligne(), REGLES, droits);
    expect('marge' in vu).toBe(visible);
  });

  it('R7 - retiré à toute profondeur, tableaux compris', () => {
    const page = {
      total: 2,
      lignes: [ligne(), { ref: 'BC-FICTIF-2', prixClient: '2.0000' }],
      commande: { lot: { sources: [[{ ref: 'L1', prixProducteur: '3' }]] } },
    };
    expect(
      sansPrixInterdits(page, REGLES, ['prix-intersocietes']),
    ).toStrictEqual({
      total: 2,
      lignes: [
        {
          ref: 'BC-FICTIF-1',
          quantite: '23.500',
          prixIntersocietes: '0.6212',
        },
        { ref: 'BC-FICTIF-2' },
      ],
      commande: { lot: { sources: [[{ ref: 'L1' }]] } },
    });
  });

  it('R7 - une liste à la racine est filtrée aussi', () => {
    expect(
      sansPrixInterdits([{ ref: 'A', marge: '1' }], REGLES, []),
    ).toStrictEqual([{ ref: 'A' }]);
  });

  it('R7 - un prix nul, à zéro ou composé est absent lui aussi', () => {
    const valeur = {
      ref: 'A',
      prixClient: null,
      prixProducteur: 0,
      marge: { montant: '5', devise: 'EUR' },
    };
    expect(sansPrixInterdits(valeur, REGLES, [])).toStrictEqual({ ref: 'A' });
  });

  // Piège : une date ou un montant de la base est un objet, pas un sac de champs.
  it('R7 - dates, montants décimaux et vides sortent intacts', () => {
    const valeur = {
      le: new Date('2026-12-29T10:00:00.000Z'),
      prixClient: new Prisma.Decimal('24000.1234'),
      prixProducteur: new Prisma.Decimal('15500.5678'),
      note: null,
      paye: false,
      colis: 0,
    };
    const vu = sansPrixInterdits(valeur, REGLES, ['prix-client']);
    expect(JSON.parse(JSON.stringify(vu))).toStrictEqual({
      le: '2026-12-29T10:00:00.000Z',
      prixClient: '24000.1234',
      note: null,
      paye: false,
      colis: 0,
    });
  });

  it('R7 - l’objet reçu n’est pas modifié', () => {
    const original = { lignes: [ligne()] };
    sansPrixInterdits(original, REGLES, []);
    expect(original).toStrictEqual({ lignes: [ligne()] });
  });
});

describe('sansPrixInterdits - objets qui cacheraient un prix', () => {
  class Commande {
    ref = 'BC-FICTIF-1';
    prixClient = '1.0000';
  }

  const INCONNUS: [string, () => unknown][] = [
    ['une instance de classe', () => new Commande()],
    ['une Map', () => new Map([['prixClient', '1.0000']])],
    [
      'un objet portant toJSON',
      () => ({ ref: 'A', toJSON: () => ({ prixClient: '1.0000' }) }),
    ],
  ];

  it.each(INCONNUS)('R7 - %s lève une erreur, partout', (_cas, creer) => {
    const filtrer = (valeur: unknown) => () =>
      sansPrixInterdits(valeur, REGLES, []);
    expect(filtrer(creer())).toThrow();
    expect(filtrer([creer()])).toThrow();
    expect(filtrer({ lignes: [{ commande: creer() }] })).toThrow();
  });

  it('R7 - une clé inhabituelle reste rendue, son contenu est filtré', () => {
    const parMois = { '2026-12': { ref: 'A', prixClient: '1.0000' } };
    expect(sansPrixInterdits(parMois, REGLES, [])).toStrictEqual({
      '2026-12': { ref: 'A' },
    });
  });
});

describe('champPermis (tris, filtres, exports)', () => {
  it.each<[string, Droit[], boolean]>([
    ['prixProducteur', ['prix-producteur'], true],
    ['prixProducteur', ['prix-client', 'prix-intersocietes'], false],
    ['prixClient', ['prix-producteur'], false],
    ['prixIntersocietes', [], false],
    ['marge', ['prix-client'], false],
    ['marge', ['prix-producteur'], false],
    ['marge', ['prix-client', 'prix-producteur'], true],
    ['ref', [], true],
  ])('R7 - %s avec %j : %s', (champ, droits, permis) => {
    expect(champPermis(champ, REGLES, droits)).toBe(permis);
  });

  it.each(['lignes.prixClient', '-prixClient', 'prixClient:desc', ''])(
    'R7 - « %s » n’est pas un nom de champ : refusé à tous',
    (champ) => {
      expect(champPermis(champ, REGLES, [])).toBe(false);
      expect(
        champPermis(champ, REGLES, [
          'prix-client',
          'prix-intersocietes',
          'prix-producteur',
          'vue-consolidee',
        ]),
      ).toBe(false);
    },
  );
});
