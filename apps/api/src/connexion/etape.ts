import type { MfaState } from '@nestjs/authentication';
import { z } from 'zod';

export const etapeSchema = z.enum(['connecte', 'code', 'configurer-code']);
export type Etape = z.infer<typeof etapeSchema>;

/** R7 : ce qu'il reste à faire avant que la session soit ouverte. */
export function etapeDe(
  compte: { sensible: boolean; codeConfigure: boolean },
  mfa: MfaState | undefined,
): Etape {
  if (compte.codeConfigure) return mfa === 'verified' ? 'connecte' : 'code';
  return compte.sensible ? 'configurer-code' : 'connecte';
}
