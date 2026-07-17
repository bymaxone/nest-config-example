/**
 * Unit tests for the config-source composition.
 *
 * Layer: unit.
 * Goal: prove the source spreads the secrets overlay over `process.env` so the
 * overlay wins on conflicting keys, encoding caller-owned precedence.
 * Mocks: `process.env` is temporarily seeded and restored around each case.
 */

import { afterEach, describe, expect, it } from '@jest/globals'

import { buildConfigSource } from './config-source.js'

const originalEnv = { ...process.env }

afterEach(() => {
  // Restore the environment so cases never leak into one another.
  for (const key of Object.keys(process.env)) delete process.env[key]
  Object.assign(process.env, originalEnv)
})

describe('buildConfigSource', () => {
  it('includes plain environment variables that the overlay does not touch', () => {
    /**
     * Pass-through scenario. A variable present only in `process.env` must
     * appear unchanged in the composed source, proving the environment is the
     * base layer.
     */
    process.env.REDIS_URL = 'redis://localhost:6379'

    expect(buildConfigSource().REDIS_URL).toBe('redis://localhost:6379')
  })

  it('lets the overlay override a conflicting environment value', () => {
    /**
     * Precedence scenario. When both layers define `AUTH_JWT_SECRET`, the
     * overlay is spread last and must win, which is the composition's whole
     * point: precedence is the caller's spread order.
     */
    process.env.AUTH_JWT_SECRET = 'value-from-plain-environment'

    expect(buildConfigSource().AUTH_JWT_SECRET).not.toBe('value-from-plain-environment')
  })
})
