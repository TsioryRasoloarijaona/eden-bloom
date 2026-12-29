import { type ExecutionContext, Injectable } from '@nestjs/common';
import { normalizeIp, ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { connexionSchema } from './connexion.schemas.js';
import { empreinte } from './jeton.js';

/** R9 : on compte par e-mail et adresse réseau ensemble. */
export const cleEssais = (ip: string | undefined, email: string) =>
  empreinte(`${normalizeIp(ip ?? '')}|${email}`);

@Injectable()
export class LimiteConnexionGuard extends ThrottlerGuard {
  /** Une saisie invalide n'est pas un essai : la validation répondra 400. */
  protected override shouldSkip(contexte: ExecutionContext) {
    const { body } = contexte.switchToHttp().getRequest<Request>();
    return Promise.resolve(!connexionSchema.safeParse(body).success);
  }

  protected override getTracker(requete: Request) {
    const { email } = connexionSchema.parse(requete.body);
    return Promise.resolve(cleEssais(requete.ip, email));
  }

  protected override generateKey(_contexte: ExecutionContext, cle: string) {
    return cle;
  }
}
