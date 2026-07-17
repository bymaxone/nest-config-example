/**
 * Unit tests for BootLabEnabledGuard.
 *
 * Layer: unit.
 * Goal: prove the guard permits requests when the feature flag is on and rejects
 * them with a 403 when it is off.
 * Mocks: none; a real ConfigService is built from a synthesized test config.
 */

import { ConfigService } from '@bymax-one/nest-config'
import { createTestConfig } from '@bymax-one/nest-config/testing'
import { ForbiddenException } from '@nestjs/common'
import { describe, expect, it } from '@jest/globals'

import { envSchema } from '../config/env.schema.js'
import type { AppConfig } from '../config/env.schema.js'
import { BootLabEnabledGuard } from './boot-lab.enabled.guard.js'

/**
 * Build a real ConfigService with the Boot Lab flag set as requested.
 *
 * The boolean is applied to the synthesized output directly rather than through
 * an override, because a `false` override would be string-mapped to `'false'`
 * and coerced back to `true` by `z.coerce.boolean`.
 */
function configWith(bootLab: boolean): ConfigService<AppConfig> {
  const base = createTestConfig(envSchema)
  return new ConfigService<AppConfig>({ ...base, features: { ...base.features, bootLab } })
}

describe('BootLabEnabledGuard', () => {
  it('permits the request when the Boot Lab flag is enabled', () => {
    /**
     * Enabled scenario. With features.bootLab true, the guard must allow the
     * request so the surface is reachable in normal operation.
     */
    const guard = new BootLabEnabledGuard(configWith(true))

    expect(guard.canActivate()).toBe(true)
  })

  it('rejects the request with a 403 when the flag is disabled', () => {
    /**
     * Disabled scenario. With features.bootLab false, the guard must throw a
     * ForbiddenException so the entire surface is disabled by configuration.
     */
    const guard = new BootLabEnabledGuard(configWith(false))

    let caught: unknown
    try {
      guard.canActivate()
    } catch (error) {
      caught = error
    }

    if (!(caught instanceof ForbiddenException)) {
      throw new Error('expected a ForbiddenException')
    }
    const body = caught.getResponse() as { error: { code: string; message: string } }
    expect(body.error).toEqual({ code: 'BOOT_LAB_DISABLED', message: 'the Boot Lab is disabled' })
  })
})
