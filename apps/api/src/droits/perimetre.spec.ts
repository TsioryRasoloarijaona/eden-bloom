import { societesLisibles } from './perimetre.js';

type Utilisateur = Parameters<typeof societesLisibles>[0];

const EB = { id: 'id-eb', code: 'EB' as const, nom: 'Eden Bloom' };
const VX = { id: 'id-vx', code: 'VX' as const, nom: 'Veggie X' };

const personne = (champs: object): Utilisateur =>
  ({
    id: 'id-fictif',
    email: 'agent@erp-essai.test',
    nom: 'Agent Fictif',
    administrateur: false,
    sensible: false,
    etape: 'connecte',
    societes: [EB, VX],
    societeActive: EB,
    droits: [],
    ...champs,
  }) as Utilisateur;

const lisibles = (champs: object) =>
  [...societesLisibles(personne(champs))].toSorted();

describe('societesLisibles', () => {
  it('R5 - la société active seulement, même en appartenant aux deux', () => {
    expect(lisibles({ droits: ['prix-producteur'] })).toEqual(['EB']);
    expect(lisibles({ societeActive: VX })).toEqual(['VX']);
  });

  it.each([EB, VX])('R3, R5 - les deux pour la direction ($code)', (active) => {
    expect(
      lisibles({ societeActive: active, droits: ['vue-consolidee'] }),
    ).toEqual(['EB', 'VX']);
  });

  it.each([EB, VX])(
    'R3 - jamais une société dont on n’est pas membre ($code seule)',
    (seule) => {
      expect(
        lisibles({
          societes: [seule],
          societeActive: seule,
          droits: ['vue-consolidee'],
        }),
      ).toEqual([seule.code]);
    },
  );

  it('R5 - aucune sans société active', () => {
    expect(lisibles({ societeActive: null })).toEqual([]);
    expect(
      lisibles({ societeActive: null, droits: ['vue-consolidee'] }),
    ).toEqual([]);
  });

  it('R4 - être administrateur n’élargit rien', () => {
    expect(lisibles({ administrateur: true })).toEqual(['EB']);
  });
});
