import { Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { Connecte, SansCodeConfigure } from './acces.guard.js';
import { AttenteCodeGuard, EnAttente } from './attente-code.guard.js';
import {
  type Activation,
  activationSchema,
  type Code,
  codeSchema,
  type Connexion,
  connexionSchema,
  etapeReponse,
} from './connexion.schemas.js';
import { ConnexionService } from './connexion.service.js';
import { clesEssai, LimiteConnexionGuard } from './limite-connexion.guard.js';

@Controller()
export class ConnexionController {
  constructor(private readonly connexion: ConnexionService) {}

  @Public()
  @UseGuards(LimiteConnexionGuard)
  @Post('connexion')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: etapeReponse })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @ApiTooManyRequestsResponse()
  async connecter(
    @Body({ schema: connexionSchema }) corps: Connexion,
    @Req() requete: Request,
  ) {
    const cles = Object.values(clesEssai(requete));
    return { etape: await this.connexion.connecter(corps, cles) };
  }

  @Public()
  @UseGuards(AttenteCodeGuard)
  @Post('connexion/code')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: etapeReponse })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @ApiTooManyRequestsResponse()
  async donnerCode(
    @EnAttente() utilisateurId: string,
    @Body({ schema: codeSchema }) { code }: Code,
  ) {
    return { etape: await this.connexion.donnerCode(utilisateurId, code) };
  }

  @Public()
  @Post('activation')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  activer(@Body({ schema: activationSchema }) corps: Activation) {
    return this.connexion.activer(corps);
  }

  @Connecte(true)
  @SansCodeConfigure(true)
  @Post('deconnexion')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse()
  deconnecter() {
    return this.connexion.deconnecter();
  }
}
