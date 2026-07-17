/**
 * @fileoverview The HTTP surface for the strict-mode metadata demonstration.
 * Documentation is JSDoc, not Swagger, matching the family convention.
 * @layer Controller
 */

import { Controller, Get, Inject } from '@nestjs/common'

import type { StrictScenariosView } from './strict-demo.service.js'
import { StrictDemoService } from './strict-demo.service.js'

/**
 * Serves the strict-mode metadata the Strict page renders.
 */
@Controller('strict')
export class StrictDemoController {
  public constructor(@Inject(StrictDemoService) private readonly service: StrictDemoService) {}

  /**
   * Return the app's strict flag and the contrasting Boot Lab scenario ids.
   *
   * @returns The strict metadata view.
   */
  @Get('scenarios')
  public getScenarios(): StrictScenariosView {
    return this.service.getScenarios()
  }
}
