/**
 * Unit tests for the request counter.
 *
 * Layer: unit.
 * Goal: prove the counter increments monotonically and returns the new total.
 * Mocks: none.
 */

import { describe, expect, it } from '@jest/globals'

import { RequestCounterService } from './request-counter.service.js'

describe('RequestCounterService', () => {
  it('increments and returns the running total on each call', () => {
    /**
     * Counting scenario. Successive calls must return 1 then 2, proving the
     * count is process-lifetime state and climbs per request.
     */
    const counter = new RequestCounterService()

    expect(counter.next()).toBe(1)
    expect(counter.next()).toBe(2)
  })
})
