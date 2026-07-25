/**
 * @fileoverview Unit tests for `formatConfigValue`.
 *
 * Verifies the null, string, and JSON-stringify-fallback branches.
 *
 * @module lib/format-config-value.test
 */

import { describe, it, expect } from 'vitest'

import { formatAnnotatedValue, formatConfigValue } from './format-config-value.js'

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

  it('falls back to String() when a value cannot be JSON serialized', () => {
    // Scenario: values JSON.stringify cannot represent — undefined (returns
    // undefined) and bigint (throws). The function must still return a string.
    // Protects: the String(value) fallback for both the undefined and throw paths.
    expect(formatConfigValue(undefined)).toBe('undefined')
    expect(formatConfigValue(10n)).toBe('10')
  })
})

describe('formatAnnotatedValue', () => {
  it('renders an undefined-typed leaf as undefined despite its null placeholder', () => {
    // Scenario: an absent optional leaf, which the API transports as
    // `value: null` with `runtimeType: 'undefined'` because JSON has no
    // undefined. Protects: the annotation winning over the placeholder, so the
    // page never shows a null the library does not actually produce.
    expect(formatAnnotatedValue(null, 'undefined')).toBe('undefined')
  })

  it('formats a present leaf through the plain formatter', () => {
    // Scenario: leaves whose runtime type is anything but undefined.
    // Protects: the delegation branch, including a genuine null-typed value.
    expect(formatAnnotatedValue(3001, 'number')).toBe('3001')
    expect(formatAnnotatedValue('info', 'string')).toBe('info')
    expect(formatAnnotatedValue(null, 'object')).toBe('null')
  })
})
