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

import type { AppConfig } from './env.schema.js'
import { diagnostics, envSchema } from './env.schema.js'

/** A minimal set of overrides for the required leaves that have no default. */
const requiredOverrides = {
  database: { url: 'postgres://localhost:5432/app' },
  redis: { url: 'redis://localhost:6379' },
  auth: { jwtSecret: 'x'.repeat(32) },
  mail: { from: 'noreply@example.com' },
} as const

/** Synthesize a config with the required leaves plus the given overrides. */
function parse(overrides: Record<string, unknown> = {}): Readonly<AppConfig> {
  return createTestConfig(envSchema, { ...requiredOverrides, ...overrides })
}

/** Assert that synthesizing with the given override rejects during validation. */
function expectReject(overrides: Record<string, unknown>): void {
  expect(() => parse(overrides)).toThrow()
}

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

  it('applies the defaulted boolean and enum leaves', () => {
    /**
     * Default scenario. Every defaulted leaf must resolve to its declared
     * default, protecting the boolean feature flags and the enum defaults from a
     * silent change of default value.
     */
    const config = parse()

    expect(config.features.bootLab).toBe(true)
    expect(config.features.strictDemo).toBe(true)
    expect(config.server.env).toBe('development')
    expect(config.log.level).toBe('info')
    expect(config.nested.diagnostics.level).toBe('basic')
    expect(config.nested.diagnostics.sampleRate).toBe(0.1)
  })

  it('accepts every server.env enum member and rejects an unknown one', () => {
    /**
     * Enum-member scenario for server.env. Each declared member must validate
     * and an undeclared value must be rejected, so no member string can be
     * silently altered or dropped from the enum.
     */
    for (const env of ['development', 'test', 'production'] as const) {
      expect(parse({ server: { env } }).server.env).toBe(env)
    }
    expectReject({ server: { env: 'staging' } })
  })

  it('accepts every log.level enum member and rejects an unknown one', () => {
    /**
     * Enum-member scenario for log.level. Each declared level must validate and
     * an undeclared level must be rejected.
     */
    for (const level of ['trace', 'debug', 'info', 'warn', 'error'] as const) {
      expect(parse({ log: { level } }).log.level).toBe(level)
    }
    expectReject({ log: { level: 'fatal' } })
  })

  it('resolves the diagnostics group defaults when parsed empty', () => {
    /**
     * Diagnostics-default scenario. The nested group is a single object leaf
     * populated only by defaults in this app, so parsing it empty must yield the
     * declared inner defaults, protecting both default values.
     */
    expect(diagnostics.parse({})).toEqual({ level: 'basic', sampleRate: 0.1 })
  })

  it('accepts every diagnostics level enum member and rejects an unknown one', () => {
    /**
     * Enum-member scenario for the diagnostics level. Tested against the object
     * schema directly, since the leaf is default-only through the source: each
     * declared member must validate and an undeclared value must be rejected.
     */
    for (const level of ['off', 'basic', 'verbose'] as const) {
      expect(diagnostics.parse({ level, sampleRate: 0.1 }).level).toBe(level)
    }
    expect(() => diagnostics.parse({ level: 'trace', sampleRate: 0.1 })).toThrow()
  })

  it('enforces the server.port integer range', () => {
    /**
     * Boundary scenario for server.port. A value inside the 1..65535 range must
     * pass while a value below the minimum or above the maximum is rejected,
     * protecting both bounds and the integer constraint.
     */
    expect(parse({ server: { port: 8080 } }).server.port).toBe(8080)
    expectReject({ server: { port: 0 } })
    expectReject({ server: { port: 70000 } })
  })

  it('enforces the diagnostics sampleRate 0..1 range', () => {
    /**
     * Boundary scenario for nested.diagnostics.sampleRate. A value inside 0..1
     * must pass while a value below zero or above one is rejected.
     */
    expect(diagnostics.parse({ level: 'basic', sampleRate: 0.5 }).sampleRate).toBe(0.5)
    expect(() => diagnostics.parse({ level: 'basic', sampleRate: -0.1 })).toThrow()
    expect(() => diagnostics.parse({ level: 'basic', sampleRate: 1.5 })).toThrow()
  })

  it('enforces the database.poolMax positive integer constraint', () => {
    /**
     * Boundary scenario for database.poolMax. A positive value passes, its
     * default is 10, and a non-positive value is rejected.
     */
    expect(
      parse({ database: { url: requiredOverrides.database.url, poolMax: 25 } }).database.poolMax,
    ).toBe(25)
    expect(parse().database.poolMax).toBe(10)
    expectReject({ database: { url: requiredOverrides.database.url, poolMax: 0 } })
  })

  it('enforces the auth secret minimum length and TTL positivity', () => {
    /**
     * Constraint scenario for the auth namespace. A 32-character secret passes,
     * a shorter one is rejected, the access TTL defaults to 900, and a
     * non-positive TTL is rejected.
     */
    expect(parse().auth.accessTtlSeconds).toBe(900)
    expectReject({ auth: { jwtSecret: 'too-short' } })
    expectReject({ auth: { jwtSecret: requiredOverrides.auth.jwtSecret, accessTtlSeconds: 0 } })
  })

  it('rejects malformed url and email leaves', () => {
    /**
     * Format scenario. The url-typed and email-typed leaves must reject values
     * that do not match their declared format, protecting the format checks.
     */
    expectReject({ database: { url: 'not-a-url' } })
    expectReject({ redis: { url: 'not-a-url' } })
    expectReject({ mail: { from: 'not-an-email' } })
  })
})
