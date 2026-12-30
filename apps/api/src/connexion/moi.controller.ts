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
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { droitsDe } from '../droits/droits.js';
import { menusDe } from '../droits/menus.js';
import { Connecte, SansCodeConfigure } from './acces.guard.js';
import {
  type ChoixLangue,
  choixLangueSchema,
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
      menus: menusDe(utilisateur.roles, code),
    };
  }

  @Put('langue')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  @ApiForbiddenResponse()
  async choisirLangue(
    @CurrentUser() { id }: UtilisateurConnecte,
    @Body({ schema: choixLangueSchema }) { langue }: ChoixLangue,
  ): Promise<void> {
    await this.connexion.choisirLangue(id, langue);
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
  const { id, email, nom, administrateur, sensible, etape, langue, roles } =
    utilisateur;
  const societeActive = utilisateur.societeActive?.code ?? null;
  return {
    id,
    email,
    nom,
    administrateur,
    sensible,
    etape,
    langue,
    societes: utilisateur.societes.map((s) => ({ code: s.code, nom: s.nom })),
    societeActive,
    droits: utilisateur.droits,
    menus:
      etape === 'connecte' && societeActive
        ? menusDe(roles, societeActive)
        : [],
  };
}
