import { CurrentUser } from '@nestjs/authentication';
import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Connecte } from '../connexion/acces.guard.js';
import type { UtilisateurConnecte } from '../connexion/session-auth.provider.js';
import {
  rechercheSchema,
  type Resultats,
  resultatsReponse,
} from './recherche.schemas.js';
import { RechercheService } from './recherche.service.js';

@Connecte(true)
@Controller('recherche')
export class RechercheController {
  constructor(private readonly recherche: RechercheService) {}

  @Get()
  @ApiOkResponse({ standardSchema: resultatsReponse })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  chercher(
    @CurrentUser() utilisateur: UtilisateurConnecte,
    @Query('texte', { schema: rechercheSchema }) texte: string,
  ): Promise<Resultats> {
    return this.recherche.chercher(utilisateur, texte);
  }
}
