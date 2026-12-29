import { type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import {
  normalizeIp,
  ThrottlerGuard,
  type ThrottlerLimitDetail,
} from '@nestjs/throttler';
import type { Request } from 'express';
import { connexionSchema } from './connexion.schemas.js';
import { EchecsService } from './echecs.service.js';
import { empreinte } from './jeton.js';

/** R9 : l'e-mail et l'adresse réseau ensemble, puis l'adresse seule. */
export function clesEssai({ ip, body }: Request) {
  const { email } = connexionSchema.parse(body);
  const adresse = normalizeIp(ip ?? '');
  return {
    couple: empreinte(`${adresse}|${email}`),
    adresse: empreinte(adresse),
  };
}

@Injectable()
export class LimiteConnexionGuard extends ThrottlerGuard {
  @Inject(EchecsService) private readonly echecs: EchecsService;

  /** Une saisie invalide n'est pas un essai : la validation répondra 400. */
  protected override shouldSkip(contexte: ExecutionContext) {
    const { body } = contexte.switchToHttp().getRequest<Request>();
    return Promise.resolve(!connexionSchema.safeParse(body).success);
  }

  protected override getTracker(requete: Request) {
    return Promise.resolve(clesEssai(requete).couple);
  }

  protected override generateKey(_contexte: ExecutionContext, cle: string) {
    return cle;
  }

  protected override async throwThrottlingException(
    contexte: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    // Refusé par l'adresse seule, donc jamais vérifié : ne compte pas contre l'e-mail.
    const { couple, adresse } = clesEssai(contexte.switchToHttp().getRequest());
    if (detail.key === adresse) await this.echecs.retirer(couple);
    return super.throwThrottlingException(contexte, detail);
  }
}
