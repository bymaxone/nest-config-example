/**
 * @fileoverview Wires the health controller and its request counter. The
 * boot-statistics token is provided globally, so this module declares no
 * imports of its own.
 * @layer Module
 */

import { Module } from '@nestjs/common'

import { HealthController } from './health.controller.js'
import { RequestCounterService } from './request-counter.service.js'

/**
 * Feature module for the health endpoint.
 */
@Module({
  controllers: [HealthController],
  providers: [RequestCounterService],
})
export class HealthModule {}
