import {
  CurrentSession,
  CurrentUser,
  type SessionRecord,
} from '@nestjs/authentication';
import { Body, Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { droitsDe } from '../droits/droits.js';
import { Connecte, SansCodeConfigure } from './acces.guard.js';
import {
  type ChoixSociete,
  choixSocieteSchema,
  type Code,
  codeSchema,
  codesSecoursReponse,
  type Moi,
  moiReponse,
  preparationReponse,
} from './connexion.schemas.js';
import { ConnexionService } from './connexion.service.js';
import type { UtilisateurConnecte } from './session-auth.provider.js';

@Connecte(true)
@Controller('moi')
@ApiUnauthorizedResponse()
export class MoiController {
  constructor(private readonly connexion: ConnexionService) {}

  @SansCodeConfigure(true)
  @Get()
  @ApiOkResponse({ standardSchema: moiReponse })
  lire(@CurrentUser() utilisateur: UtilisateurConnecte): Moi {
    return versMoi(utilisateur);
  }

  @Put('societe')
  @ApiOkResponse({ standardSchema: moiReponse })
  @ApiBadRequestResponse()
  @ApiForbiddenResponse()
  async choisirSociete(
    @CurrentUser() utilisateur: UtilisateurConnecte,
    @CurrentSession() session: SessionRecord,
    @Body({ schema: choixSocieteSchema }) { code }: ChoixSociete,
  ): Promise<Moi> {
    await this.connexion.choisirSociete(utilisateur, session.id, code);
    return {
      ...versMoi(utilisateur),
      societeActive: code,
      droits: droitsDe(utilisateur.roles, code),
    };
  }

  @SansCodeConfigure(true)
  @Post('code/preparer')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: preparationReponse })
  @ApiConflictResponse()
  preparerCode(
    @CurrentUser() utilisateur: UtilisateurConnecte,
    @CurrentSession() session: SessionRecord,
  ) {
    return this.connexion.preparerCode(utilisateur, session.id);
  }

  @SansCodeConfigure(true)
  @Post('code/confirmer')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: codesSecoursReponse })
  @ApiBadRequestResponse()
  @ApiTooManyRequestsResponse()
  async confirmerCode(
    @CurrentUser() { id }: UtilisateurConnecte,
    @Body({ schema: codeSchema }) { code }: Code,
  ) {
    return { codesSecours: await this.connexion.confirmerCode(id, code) };
  }
}

/** Champ par champ : rien d'autre ne sort. */
function versMoi(utilisateur: UtilisateurConnecte): Moi {
  const { id, email, nom, administrateur, sensible, etape } = utilisateur;
  return {
    id,
    email,
    nom,
    administrateur,
    sensible,
    etape,
    societes: utilisateur.societes.map((s) => ({ code: s.code, nom: s.nom })),
    societeActive: utilisateur.societeActive?.code ?? null,
    droits: utilisateur.droits,
  };
}
