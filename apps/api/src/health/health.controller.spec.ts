/**
 * Unit tests for the health controller.
 *
 * Layer: unit.
 * Goal: prove the served-request count climbs per call while the boot-recorded
 * validation duration stays constant, and the report shape is correct.
 * Mocks: a hand-built {@link BootStats}; a real {@link RequestCounterService}.
 */

import { describe, expect, it } from '@jest/globals'

import type { BootStats } from '../common/boot-stats.js'
import { HealthController } from './health.controller.js'
import { RequestCounterService } from './request-counter.service.js'

describe('HealthController', () => {
  it('increments servedRequests while validationDurationMs stays constant', () => {
    /**
     * No-revalidation scenario. Two calls must show the counter climb from 1 to
     * 2 while the duration holds steady, the observable proof that validation
     * ran once at bootstrap and is never repeated per request.
     */
    const bootStats: BootStats = { validationDurationMs: 9 }
    const controller = new HealthController(bootStats, new RequestCounterService())

    const first = controller.getHealth()
    const second = controller.getHealth()

    expect(first.status).toBe('up')
    expect(first.servedRequests).toBe(1)
    expect(second.servedRequests).toBe(2)
    expect(first.validationDurationMs).toBe(9)
    expect(second.validationDurationMs).toBe(9)
    expect(first.uptimeSeconds).toBeGreaterThanOrEqual(0)
  })
})
