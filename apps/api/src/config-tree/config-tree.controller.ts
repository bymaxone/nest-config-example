/**
 * @fileoverview The read-only HTTP surface over the validated configuration:
 * the masked tree and the metadata summary. Both are parameterless GET
 * endpoints, so there is no request DTO; documentation is JSDoc, not Swagger,
 * matching the family convention.
 * @layer Controller
 */

import { Controller, Get, Inject } from '@nestjs/common'

import type { ConfigMeta } from './config-tree.service.js'
import { ConfigTreeService } from './config-tree.service.js'

/**
 * Serves the masked configuration tree and its metadata summary.
 */
@Controller('config')
export class ConfigTreeController {
  public constructor(@Inject(ConfigTreeService) private readonly service: ConfigTreeService) {}

  /**
   * Return the validated configuration with secret leaves masked.
   *
   * @returns The masked configuration tree.
   */
  @Get('tree')
  public getTree(): Record<string, unknown> {
    return this.service.getMaskedTree()
  }

  /**
   * Return the configuration metadata summary.
   *
   * @returns Namespaces, leaf count, strict flag, and validation duration.
   */
  @Get('meta')
  public getMeta(): ConfigMeta {
    return this.service.getMeta()
  }
}
