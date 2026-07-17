/**
 * @fileoverview The health endpoint. It reports process uptime, the
 * boot-recorded validation duration, and a per-request served counter. The
 * counter climbing while the duration holds steady is the observable proof that
 * validation ran once at bootstrap and is never repeated per request.
 * @layer Controller
 */

import { Controller, Get, Inject } from '@nestjs/common'

import type { BootStats } from '../common/boot-stats.js'
import { BOOT_STATS } from '../common/boot-stats.js'
import { RequestCounterService } from './request-counter.service.js'

/** The payload returned by `GET /health`. */
export interface HealthReport {
  /** Liveness marker; always `up` once the process is serving. */
  readonly status: 'up'
  /** Whole seconds the process has been running. */
  readonly uptimeSeconds: number
  /** The boot-recorded validation duration in milliseconds (constant per process). */
  readonly validationDurationMs: number
  /** Requests served since start, including the current one. */
  readonly servedRequests: number
}

/**
 * Reports liveness, boot validation duration, and the served-request count.
 */
@Controller('health')
export class HealthController {
  public constructor(
    @Inject(BOOT_STATS) private readonly bootStats: BootStats,
    @Inject(RequestCounterService) private readonly counter: RequestCounterService,
  ) {}

  /**
   * Return the current health report.
   *
   * @returns Status, uptime, boot validation duration, and served-request count.
   */
  @Get()
  public getHealth(): HealthReport {
    return {
      status: 'up',
      uptimeSeconds: Math.floor(process.uptime()),
      validationDurationMs: this.bootStats.validationDurationMs,
      servedRequests: this.counter.next(),
    }
  }
}
