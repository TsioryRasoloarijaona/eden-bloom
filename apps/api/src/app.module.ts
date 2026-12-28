import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { SanteModule } from './sante/sante.module.js';

@Module({
  imports: [PrismaModule, SanteModule],
})
export class AppModule {}
