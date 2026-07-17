/**
 * @fileoverview The HTTP surface for the downstream composition demonstration:
 * a single read-only endpoint reporting what a sibling library received.
 * Documentation is JSDoc, not Swagger, matching the family convention.
 * @layer Controller
 */

import { Controller, Get, Inject } from '@nestjs/common'

import type { DownstreamOptionsView } from './downstream.service.js'
import { DownstreamService } from './downstream.service.js'

/**
 * Serves the downstream composition demonstration view.
 */
@Controller('downstream')
export class DownstreamController {
  public constructor(@Inject(DownstreamService) private readonly service: DownstreamService) {}

  /**
   * Return the fake sibling library's options and the token-composition proof.
   *
   * @returns The combined downstream composition view.
   */
  @Get('options')
  public getOptions(): DownstreamOptionsView {
    return this.service.getOptionsView()
  }
}
