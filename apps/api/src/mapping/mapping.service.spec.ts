/**
 * Unit tests for the mapping derivation service.
 *
 * Layer: unit.
 * Goal: prove the rows are derived from the schema exactly per the spec table:
 * deterministic order, correct variable names (including the legacy override and
 * camelCase-to-snake conversion), coarse types, default presence, and the
 * single deeper-group row.
 * Mocks: none; the real static schema drives the derivation.
 */

import { describe, expect, it } from '@jest/globals'

import type { MappingRow } from './mapping.service.js'
import { buildRow, MappingService, readProperties, readRequired } from './mapping.service.js'

const rows: readonly MappingRow[] = new MappingService().getRows()

/** Find the single row for a two-level path, or fail loudly. */
function row(path: string): MappingRow {
  const found = rows.find((candidate) => candidate.path === path)
  if (found === undefined) throw new Error(`no mapping row for ${path}`)
  return found
}

describe('MappingService', () => {
  it('flags the legacy-name override row for database.url', () => {
    /**
     * Override scenario. `database.url` reads `DB_CONNECTION_STRING` through
     * `.meta({ env })`, so its row must carry that variable name and mark the
     * override, which the Mapping Explorer highlights.
     */
    expect(row('database.url')).toEqual({
      path: 'database.url',
      variable: 'DB_CONNECTION_STRING',
      type: 'url',
      hasDefault: false,
      optional: false,
      overridden: true,
    })
  })

  it('derives a screaming-snake name across a camelCase leaf', () => {
    /**
     * Naming scenario. `database.poolMax` must derive `DATABASE_POOL_MAX`,
     * proving the camelCase boundary becomes an underscore exactly as the
     * library resolves the source name.
     */
    expect(row('database.poolMax').variable).toBe('DATABASE_POOL_MAX')
    expect(row('database.poolMax').hasDefault).toBe(true)
    expect(row('database.poolMax').overridden).toBe(false)
  })

  it('represents the deeper diagnostics group as one object leaf', () => {
    /**
     * Two-level boundary scenario. The mapping must stop at `nested.diagnostics`
     * and map it to the single `NESTED_DIAGNOSTICS` name, honestly showing the
     * library never descends into the deeper keys.
     */
    expect(row('nested.diagnostics')).toEqual({
      path: 'nested.diagnostics',
      variable: 'NESTED_DIAGNOSTICS',
      type: 'object',
      hasDefault: true,
      optional: false,
      overridden: false,
    })
  })

  it('classifies coarse leaf types from the schema', () => {
    /**
     * Type scenario. Each coarse type must be read from the schema node so the
     * Access page can label leaves: number, enum, email, boolean, url.
     */
    expect(row('server.port').type).toBe('number')
    expect(row('log.level').type).toBe('enum')
    expect(row('mail.from').type).toBe('email')
    expect(row('features.bootLab').type).toBe('boolean')
    expect(row('redis.url').type).toBe('url')
  })

  it('orders rows deterministically in schema order', () => {
    /**
     * Ordering scenario. The first row must be `server.port`, proving the walk
     * preserves schema definition order for a stable, diffable table.
     */
    expect(rows[0]?.path).toBe('server.port')
  })
})

describe('readProperties', () => {
  it('returns the properties map of a well-formed schema node', () => {
    /**
     * Happy-path scenario. A node carrying a record `properties` map returns
     * that map unchanged, the shape every real schema level provides.
     */
    expect(readProperties({ properties: { server: { type: 'object' } } })).toEqual({
      server: { type: 'object' },
    })
  })

  it('returns an empty map when the node itself is not a record', () => {
    /**
     * Non-record-node scenario. A non-object node cannot carry properties, so
     * the reader yields an empty map rather than throwing on a bad input.
     */
    expect(readProperties('not-a-node')).toEqual({})
  })

  it('short-circuits on null before dereferencing a properties key', () => {
    /**
     * Null-node scenario. A null node must return an empty map via the record
     * guard, never reaching a `.properties` access that would throw, so the
     * early guard is load-bearing rather than redundant with the later check.
     */
    expect(readProperties(null)).toEqual({})
    expect(readProperties(undefined)).toEqual({})
  })

  it('returns an empty map when properties is missing or not a record', () => {
    /**
     * Missing-properties scenario. A record node whose `properties` is absent or
     * not itself a record yields an empty map, keeping the walk total.
     */
    expect(readProperties({})).toEqual({})
    expect(readProperties({ properties: 'nope' })).toEqual({})
  })
})

describe('buildRow', () => {
  it('degrades a non-record leaf node to a default string row', () => {
    /**
     * Malformed-leaf scenario. A leaf node that is not a record still yields a
     * usable row: the derived variable name, the default coarse `string` type,
     * no default, and no override, instead of throwing.
     */
    expect(buildRow('server', 'port', 'not-a-node')).toEqual({
      path: 'server.port',
      variable: 'SERVER_PORT',
      type: 'string',
      hasDefault: false,
      optional: true,
      overridden: false,
    })
  })

  it('marks a leaf absent from its namespace required list as optional', () => {
    /**
     * Presence scenario. The optional flag is read from the owning namespace's
     * required list, so a leaf named there is required while one left out of it
     * is optional, which is what separates "no default" from "must be set".
     */
    expect(buildRow('mail', 'from', { type: 'string' }, ['from']).optional).toBe(false)
    expect(buildRow('mail', 'replyTo', { type: 'string' }, ['from']).optional).toBe(true)
  })

  it('classifies an integer-typed leaf node as the number label', () => {
    /**
     * Integer-type scenario. A node whose JSON-schema type is integer must map
     * to the coarse `number` label, protecting the integer-or-number branch.
     */
    expect(buildRow('server', 'port', { type: 'integer' }).type).toBe('number')
    expect(buildRow('database', 'poolMax', { type: 'number' }).type).toBe('number')
  })

  it('treats a non-string env hint as no override', () => {
    /**
     * Override-guard scenario. Only a string `env` hint marks an override, so a
     * node whose `env` is a non-string value must derive the default variable
     * name and report overridden false rather than adopting the raw value.
     */
    const row = buildRow('server', 'port', { env: 123 })

    expect(row.overridden).toBe(false)
    expect(row.variable).toBe('SERVER_PORT')
  })
})

describe('readRequired', () => {
  it('returns the required list of a well-formed namespace node', () => {
    /**
     * Happy-path scenario. A namespace node's required array is returned as-is,
     * which is what classifies each of its leaves as required or optional.
     */
    expect(readRequired({ required: ['from', 'replyTo'] })).toEqual(['from', 'replyTo'])
  })

  it('returns an empty list for a node that is not a record', () => {
    /**
     * Malformed-node scenario. A non-record node yields an empty list rather
     * than throwing, so the walk stays total over any input.
     */
    expect(readRequired('not-a-node')).toEqual([])
    expect(readRequired(null)).toEqual([])
    expect(readRequired(undefined)).toEqual([])
  })

  it('returns an empty list when required is absent or not an array', () => {
    /**
     * Shape-guard scenario. A namespace node with no required key, or one whose
     * required is not an array, must degrade to an empty list.
     */
    expect(readRequired({})).toEqual([])
    expect(readRequired({ required: 'from' })).toEqual([])
  })

  it('drops non-string entries from the required list', () => {
    /**
     * Entry-guard scenario. Only string entries name a leaf, so a mixed array
     * keeps its strings and discards everything else.
     */
    expect(readRequired({ required: ['from', 7, null, 'replyTo'] })).toEqual(['from', 'replyTo'])
  })
})

describe('MappingService optional classification', () => {
  it('marks the schema-optional leaf as optional and every other leaf as required', () => {
    /**
     * Schema scenario. `mail.replyTo` is the schema's one `.optional()` leaf, so
     * it is the only row that may be absent without a default filling it; every
     * other leaf either carries a default or must be supplied.
     */
    expect(row('mail.replyTo').optional).toBe(true)
    expect(row('mail.replyTo').hasDefault).toBe(false)
    expect(row('mail.from').optional).toBe(false)
    expect(rows.filter((entry) => entry.optional).map((entry) => entry.path)).toEqual([
      'mail.replyTo',
    ])
  })
})
