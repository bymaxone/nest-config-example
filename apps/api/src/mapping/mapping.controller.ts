/**
 * @fileoverview The read-only HTTP surface for the mapping explorer. A single
 * parameterless GET returns the schema-derived path -> variable table, so there
 * is no request DTO; documentation is JSDoc, matching the family convention of
 * no Swagger.
 * @layer Controller
 */

import { Controller, Get, Inject } from '@nestjs/common'

import type { MappingRow } from './mapping.service.js'
import { MappingService } from './mapping.service.js'

/**
 * Serves the path -> environment-variable mapping table.
 */
@Controller('config')
export class MappingController {
  public constructor(@Inject(MappingService) private readonly service: MappingService) {}

  /**
   * Return the mapping rows derived from the schema.
   *
   * @returns The `namespace.leaf` mapping rows in schema order.
   */
  @Get('mapping')
  public getMapping(): readonly MappingRow[] {
    return this.service.getRows()
  }
}
