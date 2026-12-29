import { Controller, Get } from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import { Administrateur } from '../connexion/acces.guard.js';
import { codeSocieteSchema } from '../connexion/connexion.schemas.js';
import { PrismaService } from '../prisma/prisma.service.js';

const societesReponse = z.array(
  z.object({
    id: z.uuid(),
    code: codeSocieteSchema,
    nom: z.string(),
    pays: z.string(),
    fuseauHoraire: z.string(),
  }),
);

/** R1 : lecture seule, les deux sociétés viennent de la migration. */
@Administrateur(true)
@Controller('societes')
export class SocietesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOkResponse({ standardSchema: societesReponse })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  lister(): Promise<z.infer<typeof societesReponse>> {
    return this.prisma.societe.findMany({
      select: {
        id: true,
        code: true,
        nom: true,
        pays: true,
        fuseauHoraire: true,
      },
      orderBy: { code: 'asc' },
    });
  }
}
