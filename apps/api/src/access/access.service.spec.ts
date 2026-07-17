/**
 * Unit tests for the access service.
 *
 * Layer: unit.
 * Goal: prove `get`/`has` resolve through the schema-derived whitelist
 * (masking secrets, rejecting unknown paths), the annotated tree carries
 * runtime types, and the mutation probe always throws while leaving the
 * configuration byte-identical.
 * Mocks: none; the config is a real frozen object from `createTestConfig`, and
 * `MappingService` derives its rows from the real schema, so the production
 * validate-freeze-derive pipeline runs end to end.
 */

import { ConfigService } from '@bymax-one/nest-config'
import { createTestConfig } from '@bymax-one/nest-config/testing'
import { NotFoundException } from '@nestjs/common'
import { describe, expect, it, jest } from '@jest/globals'

import { MASK } from '../common/mask.js'
import type { AppConfig } from '../config/env.schema.js'
import { envSchema } from '../config/env.schema.js'
import { MappingService } from '../mapping/mapping.service.js'
import type { AnnotatedLeaf, AnnotatedTree } from './access.service.js'
import { AccessService } from './access.service.js'

/** Read a namespace group from the annotated tree, or fail the assertion. */
function group(tree: AnnotatedTree, namespace: string): Record<string, AnnotatedLeaf> {
  const found = tree[namespace]
  if (found === undefined) throw new Error(`expected namespace: ${namespace}`)
  return found
}

/** Selective overrides accepted by {@link createConfig} and {@link buildService}. */
interface Overrides {
  readonly mail?: { readonly from?: string; readonly replyTo?: string }
}

/** Build the minimal valid, frozen config source shared across the tests. */
function createConfig(overrides: Overrides = {}): Readonly<AppConfig> {
  return createTestConfig(envSchema, {
    database: { url: 'postgres://db:5432/app' },
    redis: { url: 'redis://localhost:6379' },
    auth: { jwtSecret: 'x'.repeat(32) },
    mail: { from: 'noreply@example.com', ...overrides.mail },
  })
}

/** Build the service over a real validated config and a real mapping service. */
function buildService(overrides: Overrides = {}): AccessService {
  const config = new ConfigService<AppConfig>(createConfig(overrides))
  return new AccessService(config, new MappingService())
}

describe('AccessService', () => {
  it('resolves a known non-secret path with its real value and runtime type', () => {
    /**
     * Plain-leaf scenario. `server.port` is coerced to a number by the schema,
     * so the result must carry the real value and report `runtimeType: 'number'`.
     */
    const result = buildService().getValue('server.port')

    expect(result).toMatchObject({ path: 'server.port', runtimeType: 'number' })
    expect(typeof result.value).toBe('number')
  })

  it('masks a known secret path while still reporting its runtime type', () => {
    /**
     * Secret-leaf scenario. `auth.jwtSecret` is app-classified as a secret, so
     * the value must be masked even though the runtime type reflects the real
     * (string) underlying value.
     */
    const result = buildService().getValue('auth.jwtSecret')

    expect(result).toMatchObject({ value: MASK, runtimeType: 'string' })
  })

  it('rejects an unknown path with a 404', () => {
    /**
     * Whitelist-rejection scenario. A path absent from the schema-derived
     * mapping rows must be rejected before any resolution is attempted.
     */
    expect(() => buildService().getValue('nope.nope')).toThrow(NotFoundException)
  })

  it('reports true for a present optional leaf and false for an absent one', () => {
    /**
     * Presence scenario. `mail.replyTo` is optional with no default: absent
     * when not overridden, present once a value is supplied.
     */
    const withoutReplyTo = buildService()
    const withReplyTo = buildService({ mail: { replyTo: 'support@example.com' } })

    expect(withoutReplyTo.hasValue('mail.replyTo')).toBe(false)
    expect(withReplyTo.hasValue('mail.replyTo')).toBe(true)
  })

  it('rejects has() for an unknown path with a 404', () => {
    /**
     * Whitelist-rejection scenario, mirrored for the presence check.
     */
    expect(() => buildService().hasValue('nope.nope')).toThrow(NotFoundException)
  })

  it('builds the annotated tree with masked secrets and per-leaf runtime types', () => {
    /**
     * Tree scenario. The annotated tree must group by namespace, mask the
     * secret leaf, and report the deeper `nested.diagnostics` group as a
     * single object leaf with `runtimeType: 'object'`, honestly reflecting the
     * two-level inference boundary.
     */
    const tree = buildService().getAllAnnotated()

    expect(group(tree, 'server').port).toMatchObject({ runtimeType: 'number' })
    expect(group(tree, 'auth').jwtSecret).toMatchObject({ value: MASK, runtimeType: 'string' })
    expect(group(tree, 'nested').diagnostics).toMatchObject({ runtimeType: 'object' })
  })

  it('throws a TypeError on the mutation attempt and reports the value unchanged', () => {
    /**
     * Deep-freeze scenario. Assigning to the frozen `server` group must throw
     * in strict mode, and the probe must report that outcome verbatim.
     */
    const result = buildService().attemptMutation()

    expect(result.threw).toBe(true)
    expect(result.errorName).toBe('TypeError')
    expect(result.valueUnchanged).toBe(true)
  })

  it('restores the leaf when a regressed freeze lets the mutation succeed', () => {
    /**
     * Regression scenario. If the deep-freeze guarantee ever regresses so the
     * write silently succeeds instead of throwing, the probe must roll the leaf
     * back to its captured original, so process-wide configuration is never
     * left mutated and the snapshot still reports unchanged. A mutable clone
     * injected through `getAll` simulates the lost freeze.
     */
    const frozen = createConfig()
    const mutableRoot = structuredClone(frozen)
    const config = new ConfigService<AppConfig>(frozen)
    jest.spyOn(config, 'getAll').mockReturnValue(mutableRoot)
    const service = new AccessService(config, new MappingService())
    const originalPort = mutableRoot.server.port

    const result = service.attemptMutation()

    expect(result.threw).toBe(false)
    expect(result.valueUnchanged).toBe(true)
    expect(mutableRoot.server.port).toBe(originalPort)
  })

  it('leaves the whole configuration byte-identical, not just the targeted leaf', () => {
    /**
     * Defensive regression scenario. Independent of the probe's own report,
     * an external before/after snapshot comparison must also find the entire
     * tree unchanged, guarding against a future regression that only checks
     * the single targeted leaf.
     */
    const service = buildService()
    const before = JSON.stringify(service.getAllAnnotated())

    service.attemptMutation()

    const after = JSON.stringify(service.getAllAnnotated())
    expect(after).toBe(before)
  })
})
