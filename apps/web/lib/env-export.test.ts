/**
 * @fileoverview Unit tests for `generateEnvSkeleton`.
 *
 * Verifies the empty-input case, a single required row, a row with a default,
 * and an overridden (legacy env name) row, plus the blank-line separator
 * between multiple rows.
 *
 * @module lib/env-export.test
 */

import { describe, it, expect } from 'vitest'

import { generateEnvSkeleton } from './env-export.js'
import type { MappingRow } from './api-client.js'

describe('generateEnvSkeleton', () => {
  it('returns an empty string for no rows', () => {
    // Scenario: an empty mapping table.
    // Protects: the base case of the join/map pipeline.
    expect(generateEnvSkeleton([])).toBe('')
  })

  it('renders a required row as a bare assignment with a "required" comment', () => {
    // Scenario: a row without a default (e.g. database.url).
    // Protects: the hasDefault=false comment branch.
    const rows: readonly MappingRow[] = [
      {
        path: 'redis.url',
        variable: 'REDIS_URL',
        type: 'url',
        hasDefault: false,
        optional: false,
        overridden: false,
      },
    ]

    expect(generateEnvSkeleton(rows)).toBe('# redis.url - url (required)\nREDIS_URL=')
  })

  it('renders a defaulted row with a "has a default" comment', () => {
    // Scenario: a row with a schema default (e.g. server.port).
    // Protects: the hasDefault=true comment branch.
    const rows: readonly MappingRow[] = [
      {
        path: 'server.port',
        variable: 'SERVER_PORT',
        type: 'number',
        hasDefault: true,
        optional: false,
        overridden: false,
      },
    ]

    expect(generateEnvSkeleton(rows)).toBe('# server.port - number (has a default)\nSERVER_PORT=')
  })

  it('appends the legacy-override note for an overridden row', () => {
    // Scenario: database.url, whose variable name is a `.meta({ env })` override.
    // Protects: the overridden comment suffix.
    const rows: readonly MappingRow[] = [
      {
        path: 'database.url',
        variable: 'DB_CONNECTION_STRING',
        type: 'url',
        hasDefault: false,
        optional: false,
        overridden: true,
      },
    ]

    expect(generateEnvSkeleton(rows)).toBe(
      '# database.url - url (required, legacy env override)\nDB_CONNECTION_STRING=',
    )
  })

  it('separates multiple rows with a blank line', () => {
    // Scenario: two mapping rows.
    // Protects: the blank-line join separator between row blocks.
    const rows: readonly MappingRow[] = [
      {
        path: 'server.port',
        variable: 'SERVER_PORT',
        type: 'number',
        hasDefault: true,
        optional: false,
        overridden: false,
      },
      {
        path: 'redis.url',
        variable: 'REDIS_URL',
        type: 'url',
        hasDefault: false,
        optional: false,
        overridden: false,
      },
    ]

    expect(generateEnvSkeleton(rows)).toBe(
      '# server.port - number (has a default)\nSERVER_PORT=\n\n# redis.url - url (required)\nREDIS_URL=',
    )
  })
})
