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
import { AccessService, readTwoLevelPath, splitTwoLevelPath } from './access.service.js'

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

  it('reports an absent optional leaf as a null value with an undefined runtime type', () => {
    /**
     * Absent-optional scenario. `mail.replyTo` is whitelisted but unset, so
     * `getValue` must resolve it to `undefined`, then report `value: null`
     * (so the JSON field is always present) with `runtimeType: 'undefined'`.
     */
    const result = buildService().getValue('mail.replyTo')

    expect(result).toEqual({ path: 'mail.replyTo', value: null, runtimeType: 'undefined' })
  })

  it('rejects an unknown path with a 404', () => {
    /**
     * Whitelist-rejection scenario. A path absent from the schema-derived
     * mapping rows must be rejected before any resolution is attempted.
     */
    expect(() => buildService().getValue('nope.nope')).toThrow(NotFoundException)
    expect(() => buildService().getValue('nope.nope')).toThrow('unknown path: nope.nope')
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

  it('reports the configuration changed when the before and after snapshots differ', () => {
    /**
     * Snapshot-comparison scenario. The probe compares a full before/after
     * snapshot, so when the two differ it must report valueUnchanged false. Two
     * distinct trees injected through successive getAll calls (with a writable
     * leaf so the write does not throw) drive that negative branch.
     */
    const before = structuredClone(createConfig()) as AppConfig
    const after = structuredClone(createConfig()) as AppConfig
    after.server.port = 9999
    const config = new ConfigService<AppConfig>(createConfig())
    jest.spyOn(config, 'getAll').mockReturnValueOnce(before).mockReturnValueOnce(after)
    const service = new AccessService(config, new MappingService())

    const result = service.attemptMutation()

    expect(result.valueUnchanged).toBe(false)
  })

  it('reports empty error fields when the rejected write throws a non-Error value', () => {
    /**
     * Non-Error rejection scenario. If a frozen-write rejection surfaces a
     * thrown value that is not an `Error` instance, the probe must still report
     * `threw: true` while leaving the error name and message blank rather than
     * reading properties off a non-Error. A crafted leaf whose setter throws a
     * bare string drives that branch without a real freeze regression.
     */
    const throwingRoot = { server: {} as { port: number } }
    Object.defineProperty(throwingRoot.server, 'port', {
      configurable: true,
      get: () => 3001,
      set: () => {
        // A non-Error rejection value: the probe must tolerate a thrown value
        // that is not an Error instance without reading properties off it.
        const nonError: unknown = 'frozen-write-rejected'
        throw nonError
      },
    })
    const config = new ConfigService<AppConfig>(createConfig())
    jest.spyOn(config, 'getAll').mockReturnValue(throwingRoot as unknown as Readonly<AppConfig>)
    const service = new AccessService(config, new MappingService())

    const result = service.attemptMutation()

    expect(result).toMatchObject({ threw: true, errorName: '', message: '' })
  })
})

describe('splitTwoLevelPath', () => {
  it('splits a two-segment path into its namespace and leaf', () => {
    /**
     * Two-segment scenario, the only shape production ever passes: the path is
     * divided at its single dot into the namespace and leaf.
     */
    expect(splitTwoLevelPath('server.port')).toEqual(['server', 'port'])
  })

  it('keeps any dot beyond the first inside the leaf segment', () => {
    /**
     * Deep-path scenario. Splitting at the first dot only means a third segment
     * stays attached to the leaf, so the namespace is always a single token.
     */
    expect(splitTwoLevelPath('a.b.c')).toEqual(['a', 'b.c'])
  })

  it('yields an empty leaf when the path carries no dot', () => {
    /**
     * No-dot scenario. A dotless path resolves to the whole string as the
     * namespace and an empty leaf, keeping both segments plain strings.
     */
    expect(splitTwoLevelPath('lonely')).toEqual(['lonely', ''])
  })
})

describe('readTwoLevelPath', () => {
  it('resolves a present leaf by walking the record levels', () => {
    /**
     * Happy-path scenario. A well-formed two-level record resolves the leaf by
     * matching each segment entry in turn.
     */
    expect(readTwoLevelPath({ server: { port: 3001 } }, 'server.port')).toBe(3001)
  })

  it('returns undefined when the root is not a record', () => {
    /**
     * Non-record-root scenario. A non-object root (here `null`) cannot be
     * walked, so the resolver reports the leaf absent rather than throwing.
     */
    expect(readTwoLevelPath(null, 'server.port')).toBeUndefined()
  })

  it('returns undefined when the namespace level is absent or not a record', () => {
    /**
     * Missing-namespace scenario. A root lacking the namespace, or whose
     * namespace value is not a record, yields undefined at the second level.
     */
    expect(readTwoLevelPath({ other: { port: 1 } }, 'server.port')).toBeUndefined()
    expect(readTwoLevelPath({ server: 'not-a-record' }, 'server.port')).toBeUndefined()
  })

  it('returns undefined when the leaf is absent from its namespace', () => {
    /**
     * Missing-leaf scenario. A present namespace record without the requested
     * leaf resolves to undefined rather than a stray value.
     */
    expect(readTwoLevelPath({ server: { env: 'test' } }, 'server.port')).toBeUndefined()
  })
})
