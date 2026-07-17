/**
 * @fileoverview Wires the config-tree controller and service. The typed
 * `ConfigService` and the boot-statistics token are provided globally, so this
 * module declares no imports of its own.
 * @layer Module
 */

import { Module } from '@nestjs/common'

import { ConfigTreeController } from './config-tree.controller.js'
import { ConfigTreeService } from './config-tree.service.js'

/**
 * Feature module for the read-only configuration tree and metadata endpoints.
 */
@Module({
  controllers: [ConfigTreeController],
  providers: [ConfigTreeService],
})
export class ConfigTreeModule {}
