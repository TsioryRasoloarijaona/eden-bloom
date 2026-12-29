import {
  AuthenticationGuard,
  AuthenticationRegistry,
} from '@nestjs/authentication';
import {
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { HttpAdapterHost, Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { UtilisateurConnecte } from './session-auth.provider.js';

/** R4 : route réservée aux administrateurs. */
export const Administrateur = Reflector.createDecorator<true>();

/** R7 : route ouverte tant que le code exigé n'est pas configuré. */
export const SansCodeConfigure = Reflector.createDecorator<true>();

/**
 * Le seul garde global : la connexion d'abord (401), puis les droits (403).
 * Un seul garde, car l'ordre de deux gardes globaux dépend des imports.
 */
@Injectable()
export class AccesGuard extends AuthenticationGuard {
  constructor(
    private readonly marques: Reflector,
    adaptateur: HttpAdapterHost,
    registre: AuthenticationRegistry,
  ) {
    super(marques, adaptateur, registre);
  }

  override async canActivate(contexte: ExecutionContext): Promise<boolean> {
    await super.canActivate(contexte);

    const marque = (decorateur: typeof Administrateur) =>
      this.marques.getAllAndOverride(decorateur, [
        contexte.getHandler(),
        contexte.getClass(),
      ]) === true;
    // Absent sur une route publique seulement.
    const { user } = contexte
      .switchToHttp()
      .getRequest<Request & { user?: UtilisateurConnecte }>();

    if (user?.etape === 'configurer-code' && !marque(SansCodeConfigure)) {
      throw new ForbiddenException('Configurez d’abord le code du téléphone.');
    }
    if (marque(Administrateur) && !user?.administrateur) {
      throw new ForbiddenException('Réservé aux administrateurs.');
    }
    return true;
  }
}
