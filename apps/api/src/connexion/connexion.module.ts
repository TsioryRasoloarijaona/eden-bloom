import { AuthenticationModule } from '@nestjs/authentication';
import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import { lireConfig } from '../config.js';
import { AccesGuard } from './acces.guard.js';
import { ConnexionController } from './connexion.controller.js';
import { ConnexionService } from './connexion.service.js';
import {
  ECHECS_ADRESSE_MAX,
  ECHECS_MAX,
  EchecsService,
  FENETRE_MS,
  MESSAGE_ATTENTE,
} from './echecs.service.js';
import { clesEssai } from './limite-connexion.guard.js';
import { MoiController } from './moi.controller.js';
import { SessionAuth } from './session-auth.provider.js';
import { StockageAuthentification } from './stockage-authentification.js';

@Global()
@Module({ providers: [EchecsService], exports: [EchecsService] })
export class EchecsModule {}

@Module({
  imports: [
    EchecsModule,
    AuthenticationModule.forRootAsync({
      globalGuard: false, // AccesGuard le remplace et l'étend
      useFactory: () => {
        const { webOrigin } = lireConfig(process.env);
        return {
          session: {
            idleTtl: '8h', // R11
            absoluteTtl: '7d',
            trustedOrigins: [webOrigin],
          },
          mfa: {
            issuer: 'ERP Eden Bloom',
            // Pas en clair : StockageAuthentification chiffre lui-même, pour
            // pouvoir relire une clé en attente (moi/code/preparer).
            encryption: false,
            maxAttempts: ECHECS_MAX, // R9
            lockoutWindow: FENETRE_MS,
            recoveryCodes: 10, // R8
          },
        };
      },
    }),
    ThrottlerModule.forRootAsync({
      inject: [EchecsService],
      useFactory: (storage: EchecsService) => ({
        // Dans cet ordre : un essai déjà refusé pour l'e-mail n'use pas le
        // plafond de l'adresse, que tout un bureau partage.
        throttlers: [
          { limit: ECHECS_MAX, ttl: FENETRE_MS },
          {
            name: 'adresse',
            limit: ECHECS_ADRESSE_MAX,
            ttl: FENETRE_MS,
            getTracker: (requete) => clesEssai(requete as Request).adresse,
          },
        ],
        errorMessage: MESSAGE_ATTENTE,
        storage,
      }),
    }),
  ],
  controllers: [ConnexionController, MoiController],
  providers: [
    ConnexionService,
    SessionAuth,
    StockageAuthentification,
    { provide: APP_GUARD, useClass: AccesGuard },
  ],
})
export class ConnexionModule {}
