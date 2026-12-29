import { Module } from '@nestjs/common';
import { ConnexionModule } from './connexion/connexion.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SanteModule } from './sante/sante.module.js';
import { SocietesModule } from './societes/societes.module.js';
import { UtilisateursModule } from './utilisateurs/utilisateurs.module.js';

@Module({
  imports: [
    PrismaModule,
    SanteModule,
    ConnexionModule,
    SocietesModule,
    UtilisateursModule,
  ],
})
export class AppModule {}
