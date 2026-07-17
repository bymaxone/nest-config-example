/**
 * @fileoverview The HTTP surface for the scoped registration demonstration.
 * Documentation is JSDoc, not Swagger, matching the family convention.
 * @layer Controller
 */

import { Controller, Get, Inject } from '@nestjs/common'

import type { ScopedInfoView } from './scoped-info.service.js'
import { ScopedInfoService } from './scoped-info.service.js'

/**
 * Serves the scoped demonstration module's own configuration values.
 */
@Controller('scoped')
export class ScopedController {
  public constructor(@Inject(ScopedInfoService) private readonly service: ScopedInfoService) {}

  /**
   * Return the scoped demonstration's current values.
   *
   * @returns The label and TTL leaves resolved from the module-scoped config.
   */
  @Get('info')
  public getInfo(): ScopedInfoView {
    return this.service.getInfo()
  }
}
