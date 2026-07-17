/**
 * Unit tests for the config module registration options.
 *
 * Layer: unit.
 * Goal: prove the factory pins the schema, the non-strict flag, and the
 * value-free hook, and composes a source that lets the overlay win.
 * Mocks: none; the real overlay and schema are composed.
 */

import { describe, expect, it } from '@jest/globals'

import { envSchema } from './env.schema.js'
import { APP_CONFIG_STRICT, buildConfigModuleOptions } from './config.options.js'

describe('buildConfigModuleOptions', () => {
  it('pins the schema, the non-strict flag, and the value-free hook', () => {
    /**
     * Registration scenario. The factory must hand the library the app's schema,
     * the deliberate non-strict setting, and an observability hook, so a single
     * registration is fully described in one place.
     */
    const options = buildConfigModuleOptions()

    expect(options.schema).toBe(envSchema)
    expect(options.strict).toBe(APP_CONFIG_STRICT)
    expect(typeof options.onValidationError).toBe('function')
  })

  it('composes a source in which the overlay overrides the environment', () => {
    /**
     * Composition scenario. The source must carry the overlay's materialized
     * secret, proving the spread order gives the overlay precedence over the
     * process environment.
     */
    const source = buildConfigModuleOptions().source ?? {}

    expect(source.AUTH_JWT_SECRET).toContain('fake')
  })
})
