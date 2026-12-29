import { Public } from '@nestjs/authentication';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { SanteService } from './sante.service.js';

const santeOk = z.object({ statut: z.literal('ok'), base: z.literal('ok') });
const santeIndisponible = z.object({
  statut: z.literal('indisponible'),
  base: z.literal('indisponible'),
});

@Public()
@Controller('health')
export class SanteController {
  constructor(private readonly sante: SanteService) {}

  @Get()
  @ApiOkResponse({ standardSchema: santeOk })
  @ApiServiceUnavailableResponse({ standardSchema: santeIndisponible })
  async lire(): Promise<z.infer<typeof santeOk>> {
    if (await this.sante.baseRepond()) return { statut: 'ok', base: 'ok' };
    throw new ServiceUnavailableException({
      statut: 'indisponible',
      base: 'indisponible',
    } satisfies z.infer<typeof santeIndisponible>);
  }
}
