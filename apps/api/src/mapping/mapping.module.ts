/**
 * @fileoverview Wires the mapping controller and its schema-derivation service.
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
})
export class MappingModule {}
