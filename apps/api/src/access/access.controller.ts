/**
 * @fileoverview The typed access HTTP surface: `get`/`has` by dot-path, the
 * annotated full tree, and the deep-freeze mutation probe. Path parameters
 * arrive as plain query strings; `AccessService` is the sole place that
 * resolves them against the schema-derived whitelist, so the controller stays
 * a thin adapter with no parsing or validation logic of its own. Documentation
 * is JSDoc, not Swagger, matching the family convention.
 * @layer Controller
 */

import { Controller, Get, HttpCode, Inject, Post, Query } from '@nestjs/common'

import type { AccessValueResult, AnnotatedTree, MutationProbeResult } from './access.service.js'
import { AccessService } from './access.service.js'

/** The response shape of `GET /access/has`. */
export interface AccessHasResult {
  /** The requested dot-path, echoed back for the caller's convenience. */
  readonly path: string
  /** Whether the resolved value at that path is not `undefined`. */
  readonly present: boolean
}

/**
 * Serves typed dot-path access, presence checks, the annotated tree, and the
 * immutability mutation probe.
 */
@Controller('access')
export class AccessController {
  public constructor(@Inject(AccessService) private readonly service: AccessService) {}

  /**
   * Resolve a single dot-path to its value and runtime type.
   *
   * @param path - The `namespace.leaf` dot-path from the `path` query string.
   * @returns The path, its (possibly masked) value, and its runtime type.
   */
  @Get('get')
  public getValue(@Query('path') path: string): AccessValueResult {
    return this.service.getValue(path)
  }

  /**
   * Report whether a dot-path resolves to a defined value.
   *
   * @param path - The `namespace.leaf` dot-path from the `path` query string.
   * @returns The requested path and whether it resolves to a defined value.
   */
  @Get('has')
  public hasValue(@Query('path') path: string): AccessHasResult {
    return { path, present: this.service.hasValue(path) }
  }

  /**
   * Return the masked configuration tree annotated with each leaf's runtime type.
   *
   * @returns The annotated tree served to the Access page.
   */
  @Get('all')
  public getAll(): AnnotatedTree {
    return this.service.getAllAnnotated()
  }

  /**
   * Attempt the deep-freeze mutation probe and report its outcome.
   *
   * @returns Whether the attempt threw, the caught error, and whether the
   * configuration snapshot stayed unchanged.
   */
  @Post('mutate')
  @HttpCode(200)
  public mutate(): MutationProbeResult {
    return this.service.attemptMutation()
  }
}
