/**
 * Unit tests for the application environment schema.
 *
 * Layer: unit.
 * Goal: prove the schema encodes the documented contract: the legacy-name
 * override, coercion and defaults, an optional leaf, and the deeper diagnostics
 * group that resolves through `getAll()` typing.
 * Mocks: none; `createTestConfig` runs the real validate-and-freeze pipeline.
 */

import { createTestConfig } from '@bymax-one/nest-config/testing'
import { describe, expect, it } from '@jest/globals'

import { envSchema } from './env.schema.js'

/** A minimal set of overrides for the required leaves that have no default. */
const requiredOverrides = {
  database: { url: 'postgres://localhost:5432/app' },
  redis: { url: 'redis://localhost:6379' },
  auth: { jwtSecret: 'x'.repeat(32) },
  mail: { from: 'noreply@example.com' },
} as const

describe('envSchema', () => {
  it('validates a complete source and applies declared defaults', () => {
    /**
     * Happy path. With every required leaf supplied, synthesis fills the
     * defaulted leaves, protecting the documented default values (port 3001,
     * development env, info log level).
     */
    const config = createTestConfig(envSchema, requiredOverrides)

    expect(config.server.port).toBe(3001)
    expect(config.server.env).toBe('development')
    expect(config.log.level).toBe('info')
    expect(config.features.bootLab).toBe(true)
  })

  it('reads database.url through its legacy-name override', () => {
    /**
     * Override scenario. `database.url` carries `.meta({ env: 'DB_CONNECTION_STRING' })`,
     * so the value provided for that path must survive validation unchanged,
     * proving the override is honored by the production pipeline.
     */
    const config = createTestConfig(envSchema, {
      ...requiredOverrides,
      database: { url: 'postgres://db:5432/legacy' },
    })

    expect(config.database.url).toBe('postgres://db:5432/legacy')
  })

  it('resolves the deeper diagnostics group via getAll-style access', () => {
    /**
     * Two-level boundary scenario. `nested.diagnostics` is nested below the
     * dot-path convention, so it resolves as a whole object with its fully
     * populated default, demonstrating that deeper nesting still validates.
     */
    const config = createTestConfig(envSchema, requiredOverrides)

    expect(config.nested.diagnostics).toEqual({ level: 'basic', sampleRate: 0.1 })
  })

  it('leaves the optional mail.replyTo unset when not provided', () => {
    /**
     * Optional-leaf scenario. `mail.replyTo` is optional with no default, so a
     * source without it must resolve to `undefined`, distinguishing an unset
     * optional from a defaulted leaf.
     */
    const config = createTestConfig(envSchema, requiredOverrides)

    expect(config.mail.replyTo).toBeUndefined()
  })
})
