import 'dotenv/config';
import { ConflictException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { lireConfig } from './config.js';
import { creationSchema } from './utilisateurs/utilisateurs.schemas.js';
import { UtilisateursService } from './utilisateurs/utilisateurs.service.js';

// pnpm admin:creer <e-mail> "<prénom et nom>"
process.exitCode = await creer(process.argv.slice(2));

async function creer(saisis: string[]): Promise<number> {
  const [email, nom] = saisis;
  const saisie = creationSchema.safeParse({
    email,
    nom,
    societes: ['EB', 'VX'],
    administrateur: true,
    sensible: true,
  });
  if (saisis.length !== 2 || !saisie.success) {
    console.error('Usage : pnpm admin:creer <e-mail> "<prénom et nom>"');
    console.error('E-mail illisible, nom absent ou nom sans guillemets.');
    return 1;
  }
  lireConfig(process.env); // nomme la variable fautive, sans sa valeur
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const { lienActivation, expireLe } = await app
      .get(UtilisateursService)
      .creer(saisie.data, null);
    console.log(`Lien d’activation, valable jusqu’au ${expireLe} :`);
    console.log(lienActivation);
    return 0;
  } catch (erreur) {
    // L'erreur de Prisma peut nommer le serveur : on ne l'affiche pas.
    console.error(
      erreur instanceof ConflictException
        ? erreur.message
        : 'Échec : base injoignable ou migrations non appliquées.',
    );
    return 1;
  } finally {
    await app.close();
  }
}
