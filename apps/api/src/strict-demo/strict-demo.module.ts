/**
 * @fileoverview Wires the strict-mode metadata controller and service.
 * @layer Module
 */

import { Module } from '@nestjs/common'

import { StrictDemoController } from './strict-demo.controller.js'
import { StrictDemoService } from './strict-demo.service.js'

/**
 * Feature module for the strict-mode metadata endpoint.
 */
@Module({
  controllers: [StrictDemoController],
  providers: [StrictDemoService],
})
export class StrictDemoModule {}
