/**
 * @fileoverview Unit tests for `formatConfigValue`.
 *
 * Verifies the null, string, and JSON-stringify-fallback branches.
 *
 * @module lib/format-config-value.test
 */

import { describe, it, expect } from 'vitest'

import { formatConfigValue } from './format-config-value.js'

describe('formatConfigValue', () => {
  it('formats a null value as the literal string "null"', () => {
    // Scenario: an unset optional leaf resolves to null.
    // Protects: the null branch.
    expect(formatConfigValue(null)).toBe('null')
  })

  it('returns a string value unchanged', () => {
    // Scenario: a string leaf, including an already-masked secret placeholder.
    // Protects: the string passthrough branch (no extra quoting).
    expect(formatConfigValue('********')).toBe('********')
  })

  it('JSON-stringifies a non-string, non-null value', () => {
    // Scenario: a number and a boolean leaf.
    // Protects: the JSON.stringify fallback branch.
    expect(formatConfigValue(3001)).toBe('3001')
    expect(formatConfigValue(true)).toBe('true')
  })
})
