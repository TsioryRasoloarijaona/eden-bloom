import { Module } from '@nestjs/common';
import { SocietesController } from './societes.controller.js';

@Module({ controllers: [SocietesController] })
export class SocietesModule {}
