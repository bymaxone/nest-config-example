/**
 * Unit tests for the scoped info service.
 *
 * Layer: unit.
 * Goal: prove the service reports the scoped schema's defaulted values, and an
 * override on the tiny scoped schema flows through unchanged.
 * Mocks: none; the config is a real frozen object from `createTestConfig`
 * built against the scoped schema.
 */

import { ConfigService } from '@bymax-one/nest-config'
import { createTestConfig } from '@bymax-one/nest-config/testing'
import { describe, expect, it } from '@jest/globals'

import type { ScopedConfig } from './scoped-env.schema.js'
import { scopedEnvSchema } from './scoped-env.schema.js'
import { ScopedInfoService } from './scoped-info.service.js'

describe('ScopedInfoService', () => {
  it('reports the schema-defaulted label and ttlSeconds with no overrides', () => {
    /**
     * Default scenario. Both scoped leaves declare a default, so a config
     * synthesized with no overrides must report exactly those defaults.
     */
    const config = new ConfigService<ScopedConfig>(createTestConfig(scopedEnvSchema))
    const service = new ScopedInfoService(config)

    expect(service.getInfo()).toEqual({ label: 'scoped-demo', ttlSeconds: 60 })
  })

  it('reports an overridden value when the scoped config is customized', () => {
    /**
     * Override scenario. A supplied override on the tiny scoped schema must
     * flow through to the served view unchanged.
     */
    const config = new ConfigService<ScopedConfig>(
      createTestConfig(scopedEnvSchema, { scopedDemo: { label: 'custom', ttlSeconds: 120 } }),
    )
    const service = new ScopedInfoService(config)

    expect(service.getInfo()).toEqual({ label: 'custom', ttlSeconds: 120 })
  })
})
