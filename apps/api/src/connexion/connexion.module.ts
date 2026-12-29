import { AuthenticationModule } from '@nestjs/authentication';
import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { lireConfig } from '../config.js';
import { AccesGuard } from './acces.guard.js';
import { ConnexionController } from './connexion.controller.js';
import { ConnexionService } from './connexion.service.js';
import {
  ECHECS_MAX,
  EchecsService,
  FENETRE_MS,
  MESSAGE_ATTENTE,
} from './echecs.service.js';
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
        const { webOrigin, cleChiffrement } = lireConfig(process.env);
        return {
          session: {
            idleTtl: '8h', // R11
            absoluteTtl: '7d',
            trustedOrigins: [webOrigin],
          },
          mfa: {
            issuer: 'ERP Eden Bloom',
            encryption: { keys: [cleChiffrement] },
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
        throttlers: [{ limit: ECHECS_MAX, ttl: FENETRE_MS }],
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
