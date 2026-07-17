/**
 * Unit tests for the raw-config-root factory provider.
 *
 * Layer: unit.
 * Goal: prove the token-based provider wires `BYMAX_CONFIG` straight through to
 * `RAW_CONFIG_ROOT` with an identity factory, re-exposing the frozen root by
 * reference rather than copying or reshaping it.
 * Mocks: none; a real frozen config from `createTestConfig` stands in for the
 * library's `BYMAX_CONFIG` value.
 */

import { BYMAX_CONFIG } from '@bymax-one/nest-config'
import { createTestConfig } from '@bymax-one/nest-config/testing'
import { describe, expect, it } from '@jest/globals'

import type { AppConfig } from '../config/env.schema.js'
import { envSchema } from '../config/env.schema.js'
import { RAW_CONFIG_ROOT, rawConfigRootProvider } from './raw-config-root.provider.js'

/** Build a minimal valid frozen config to stand in for the injected root. */
function frozenConfig(): Readonly<AppConfig> {
  return createTestConfig(envSchema, {
    database: { url: 'postgres://db:5432/app' },
    redis: { url: 'redis://localhost:6379' },
    auth: { jwtSecret: 'x'.repeat(32) },
    mail: { from: 'noreply@example.com' },
  })
}

describe('rawConfigRootProvider', () => {
  it('declares token-based wiring from BYMAX_CONFIG to RAW_CONFIG_ROOT', () => {
    /**
     * Wiring scenario. The provider must expose the raw-root token and inject
     * the library's frozen-config token, making the token-based composition
     * explicit rather than reading through a ConfigService.
     */
    expect(rawConfigRootProvider.provide).toBe(RAW_CONFIG_ROOT)
    expect(rawConfigRootProvider.inject).toEqual([BYMAX_CONFIG])
  })

  it('re-exposes the injected frozen root by reference through its factory', () => {
    /**
     * Identity scenario. The factory is deliberately the identity function, so
     * the value handed to RAW_CONFIG_ROOT must be the very same reference the
     * container injected, proving no copy or reshape happens in between.
     */
    const config = frozenConfig()

    const provided = rawConfigRootProvider.useFactory(config)

    expect(provided).toBe(config)
  })
})
