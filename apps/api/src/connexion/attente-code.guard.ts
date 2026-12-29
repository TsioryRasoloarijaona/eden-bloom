import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { SessionAuth } from './session-auth.provider.js';

type RequeteEnAttente = Request & { enAttente?: string };

/** L'identifiant de la personne qui a donné son mot de passe, pas encore son code. */
export const EnAttente = createParamDecorator(
  (_: unknown, contexte: ExecutionContext) =>
    contexte.switchToHttp().getRequest<RequeteEnAttente>().enAttente,
);

/** R7 : le code ne se donne qu'après le mot de passe. */
@Injectable()
export class AttenteCodeGuard implements CanActivate {
  constructor(private readonly sessions: SessionAuth) {}

  async canActivate(contexte: ExecutionContext): Promise<boolean> {
    const resultat = await this.sessions.authenticate(contexte);
    if (resultat?.mfa !== 'pending') throw new UnauthorizedException();
    contexte.switchToHttp().getRequest<RequeteEnAttente>().enAttente =
      resultat.user.id;
    return true;
  }
}
