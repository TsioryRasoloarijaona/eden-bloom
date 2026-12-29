import { CurrentUser } from '@nestjs/authentication';
import {
  type CallHandler,
  Controller,
  type ExecutionContext,
  Get,
  HttpCode,
  type ModuleMetadata,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import type { Request, Response } from 'express';
import { of } from 'rxjs';
import type { UtilisateurConnecte } from '../src/connexion/session-auth.provider.js';

/** Demande de s'arrêter juste après les gardes, sans exécuter la route. */
export const SONDE = 'x-essai-sonde';
/** Réponse : les gardes ont laissé passer. */
export const FRANCHI = 'x-essai-franchi';

export const PIECES = [
  { id: 'piece-eb', societe: 'EB' },
  { id: 'piece-vx', societe: 'VX' },
];

const lignePrix = (ref: string) => ({
  ref,
  prixProducteur: '0.4537',
  prixIntersocietes: '0.6212',
  prixClient: '1.1234',
  marge: '0.6697',
});

/**
 * Routes qui n'existent que dans les tests, derrière le vrai garde global.
 * Imports dynamiques : creerApp recharge les modules, et un décorateur venu
 * d'un autre chargement serait invisible pour le garde.
 */
export async function routesEssai(): Promise<ModuleMetadata> {
  const { Connecte, Droit } = await import('../src/connexion/acces.guard.js');
  const { societesLisibles } = await import('../src/droits/perimetre.js');
  const { sansPrixInterdits } = await import('../src/droits/prix.js');

  @Controller('essai')
  class EssaiController {
    /** R9 : l'oubli que le garde doit rattraper. */
    @Get('oubliee')
    oubliee() {
      return { ok: true };
    }

    @Connecte(true)
    @Get('connecte')
    connecte() {
      return { ok: true };
    }

    @Droit('prix-producteur')
    @Get('droits/prix-producteur')
    producteur() {
      return { ok: true };
    }

    @Droit('prix-intersocietes')
    @Get('droits/prix-intersocietes')
    intersocietes() {
      return { ok: true };
    }

    @Droit('prix-client')
    @Get('droits/prix-client')
    client() {
      return { ok: true };
    }

    @Droit('vue-consolidee')
    @Get('droits/vue-consolidee')
    consolidee() {
      return { ok: true };
    }

    @Droit('liberer-lot')
    @Post('lots/:id/liberer')
    @HttpCode(200)
    liberer() {
      return { ok: true };
    }

    @Connecte(true)
    @Get('prix')
    prix(@CurrentUser() { droits }: UtilisateurConnecte) {
      return sansPrixInterdits(
        { ...lignePrix('A'), lignes: [lignePrix('B')] },
        {
          prixProducteur: ['prix-producteur'],
          prixIntersocietes: ['prix-intersocietes'],
          prixClient: ['prix-client'],
          marge: ['prix-producteur', 'prix-client'],
        },
        droits,
      );
    }

    @Connecte(true)
    @Get('pieces/:id')
    piece(
      @CurrentUser() utilisateur: UtilisateurConnecte,
      @Param('id') id: string,
    ) {
      const lisibles: string[] = [...societesLisibles(utilisateur)];
      const piece = PIECES.find(
        (p) => p.id === id && lisibles.includes(p.societe),
      );
      if (!piece) throw new NotFoundException('Pièce introuvable.');
      return piece;
    }
  }

  /** Le droit déclaré une fois pour tout un contrôleur. */
  @Droit('prix-producteur')
  @Controller('essai-classe')
  class EssaiClasseController {
    @Get()
    lire() {
      return { ok: true };
    }
  }

  /** Un droit sur la classe et un autre sur la méthode : les deux sont exigés. */
  @Droit('prix-producteur')
  @Controller('essai-double')
  class EssaiDoubleController {
    @Droit('prix-intersocietes')
    @Get()
    lire() {
      return { ok: true };
    }
  }

  const sonde = {
    intercept(contexte: ExecutionContext, suite: CallHandler) {
      const http = contexte.switchToHttp();
      if (!http.getRequest<Request>().headers[SONDE]) return suite.handle();
      http.getResponse<Response>().setHeader(FRANCHI, 'oui');
      return of({ sonde: true });
    },
  };

  return {
    controllers: [
      EssaiController,
      EssaiClasseController,
      EssaiDoubleController,
    ],
    providers: [{ provide: APP_INTERCEPTOR, useValue: sonde }],
  };
}
