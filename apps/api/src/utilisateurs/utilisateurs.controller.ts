import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Administrateur } from '../connexion/acces.guard.js';
import type { UtilisateurConnecte } from '../connexion/session-auth.provider.js';
import {
  type Creation,
  creationReponse,
  creationSchema,
  idSchema,
  lienReponse,
  listeReponse,
  type Modification,
  modificationSchema,
  utilisateurReponse,
} from './utilisateurs.schemas.js';
import { UtilisateursService } from './utilisateurs.service.js';

@Administrateur(true)
@Controller('utilisateurs')
@ApiUnauthorizedResponse()
@ApiForbiddenResponse()
export class UtilisateursController {
  constructor(private readonly utilisateurs: UtilisateursService) {}

  @Get()
  @ApiOkResponse({ standardSchema: listeReponse })
  lister() {
    return this.utilisateurs.lister();
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: creationReponse })
  @ApiBadRequestResponse()
  @ApiConflictResponse()
  creer(
    @Body({ schema: creationSchema }) corps: Creation,
    @CurrentUser() auteur: UtilisateurConnecte,
  ) {
    return this.utilisateurs.creer(corps, auteur.id);
  }

  @Get(':id')
  @ApiOkResponse({ standardSchema: utilisateurReponse })
  @ApiNotFoundResponse()
  lire(@Param('id', { schema: idSchema }) id: string) {
    return this.utilisateurs.lire(id);
  }

  @Patch(':id')
  @ApiOkResponse({ standardSchema: utilisateurReponse })
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  modifier(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: modificationSchema }) corps: Modification,
    @CurrentUser() auteur: UtilisateurConnecte,
  ) {
    return this.utilisateurs.modifier(id, corps, auteur.id);
  }

  @Post(':id/lien')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: lienReponse })
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  nouveauLien(
    @Param('id', { schema: idSchema }) id: string,
    @CurrentUser() auteur: UtilisateurConnecte,
  ) {
    return this.utilisateurs.nouveauLien(id, auteur.id);
  }

  @Post(':id/reinitialiser-code')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  reinitialiserCode(
    @Param('id', { schema: idSchema }) id: string,
    @CurrentUser() auteur: UtilisateurConnecte,
  ) {
    return this.utilisateurs.reinitialiserCode(id, auteur.id);
  }
}
