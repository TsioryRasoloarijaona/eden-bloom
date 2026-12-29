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
import type { Droit as NomDroit } from '../droits/droits.js';
import type { UtilisateurConnecte } from './session-auth.provider.js';

/** R4 : route réservée aux administrateurs. */
export const Administrateur = Reflector.createDecorator<true>();

/**
 * Route réservée à qui a ce droit dans la société active. Un sur la classe et un
 * sur la méthode : les deux sont exigés. Deux sur la même cible ne s'ajoutent
 * pas, un seul est retenu.
 */
export const Droit = Reflector.createDecorator<NomDroit>();

/** Route ouverte à toute personne connectée. */
export const Connecte = Reflector.createDecorator<true>();

/** R7 : route ouverte tant que le code exigé n'est pas configuré. */
export const SansCodeConfigure = Reflector.createDecorator<true>();

/**
 * Le seul garde global : la connexion d'abord (401), puis les droits (403).
 * Une route qui ne déclare rien est refusée à tous ; @Administrateur et @Droit
 * s'ajoutent. Un seul garde, car l'ordre de deux gardes globaux dépend des imports.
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

    const cibles = [contexte.getHandler(), contexte.getClass()];
    const marque = (decorateur: typeof Administrateur) =>
      this.marques.getAllAndOverride(decorateur, cibles) === true;
    const droits = this.marques
      .getAll(Droit, cibles)
      .filter((droit) => droit !== undefined);
    // undefined sur une route publique seulement.
    const { user } = contexte
      .switchToHttp()
      .getRequest<Request & { user?: UtilisateurConnecte | null }>();

    if (user?.etape === 'configurer-code' && !marque(SansCodeConfigure)) {
      throw new ForbiddenException('Configurez d’abord le code du téléphone.');
    }
    if (marque(Administrateur) && !user?.administrateur) {
      throw new ForbiddenException('Réservé aux administrateurs.');
    }
    if (!droits.every((droit) => user?.droits.includes(droit))) {
      throw new ForbiddenException('Votre rôle ne permet pas cette action.');
    }
    const declaree =
      marque(Administrateur) || droits.length > 0 || marque(Connecte);
    if (user !== undefined && !(user && declaree)) {
      throw new ForbiddenException('Accès refusé.');
    }
    return true;
  }
}
