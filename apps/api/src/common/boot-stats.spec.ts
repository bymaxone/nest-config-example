/**
 * Unit tests for the boot-statistics holder.
 *
 * Layer: unit.
 * Goal: prove the bootstrap can record the measured duration once into the
 * shared holder that the DI container hands to consumers.
 * Mocks: none.
 */

import { describe, expect, it } from '@jest/globals'

import { bootStats, recordValidationDuration } from './boot-stats.js'

describe('recordValidationDuration', () => {
  it('writes the measured duration into the shared holder', () => {
    /**
     * Recording scenario. Consumers inject the same holder object, so writing
     * the duration into it must be observable through the shared reference,
     * which is how `/health` and `/config/meta` later read the value.
     */
    recordValidationDuration(12.345)

    expect(bootStats.validationDurationMs).toBe(12.345)
  })
})
