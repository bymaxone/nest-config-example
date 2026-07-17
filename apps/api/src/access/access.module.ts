/**
 * @fileoverview Wires the access controller and service. `MappingModule` is
 * imported for its exported `MappingService`, the schema-derived source of the
 * runtime path whitelist.
 * @layer Module
 */

import { Module } from '@nestjs/common'

import { MappingModule } from '../mapping/mapping.module.js'
import { AccessController } from './access.controller.js'
import { AccessService } from './access.service.js'

/**
 * Feature module for the typed dot-path access, presence, tree, and mutation
 * probe endpoints.
 */
@Module({
  imports: [MappingModule],
  controllers: [AccessController],
  providers: [AccessService],
})
export class AccessModule {}
