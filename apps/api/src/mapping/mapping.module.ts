/**
 * @fileoverview Wires the mapping controller and its schema-derivation service.
 * The service is exported so other feature modules (the access whitelist) can
 * reuse the same schema-derived rows instead of re-deriving them.
 * @layer Module
 */

import { Module } from '@nestjs/common'

import { MappingController } from './mapping.controller.js'
import { MappingService } from './mapping.service.js'

/**
 * Feature module for the schema-derived mapping explorer endpoint.
 */
@Module({
  controllers: [MappingController],
  providers: [MappingService],
  exports: [MappingService],
})
export class MappingModule {}
