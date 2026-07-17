/**
 * @fileoverview Wires the testing cookbook feature: the controller and the
 * service that loads its recipes from the repository's own spec files.
 * @layer Module
 */

import { Module } from '@nestjs/common'

import { TestingCookbookController } from './testing-cookbook.controller.js'
import { TestingCookbookService } from './testing-cookbook.service.js'

/**
 * Feature module for the testing cookbook surface.
 */
@Module({
  controllers: [TestingCookbookController],
  providers: [TestingCookbookService],
})
export class TestingCookbookModule {}
