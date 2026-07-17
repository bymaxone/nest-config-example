/**
 * Unit tests for the validation-error observability hook.
 *
 * Layer: unit.
 * Goal: prove the hook logs a value-free summary (count and per-code tally) and
 * never echoes a variable name or a received value.
 * Mocks: `console.error` is spied to capture the emitted summary.
 */

import type { ConfigIssue } from '@bymax-one/nest-config'
import { describe, expect, it, jest } from '@jest/globals'

import { logConfigIssues } from './on-validation-error.js'

const issues: ReadonlyArray<ConfigIssue> = [
  {
    path: 'log.level',
    variable: 'LOG_LEVEL',
    code: 'BYMAX_CONFIG_INVALID',
    message: 'invalid value',
  },
  {
    path: 'redis.url',
    variable: 'REDIS_URL',
    code: 'BYMAX_CONFIG_MISSING',
    message: 'missing required value',
  },
  {
    path: 'database.url',
    variable: 'DB_CONNECTION_STRING',
    code: 'BYMAX_CONFIG_INVALID',
    message: 'invalid value',
  },
]

describe('logConfigIssues', () => {
  it('reports the total count and a per-code tally', () => {
    /**
     * Summary scenario. The hook must aggregate by code so an operator sees the
     * shape of the failure at a glance, protecting the concise-summary contract.
     */
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined)

    logConfigIssues(issues)

    const line = String(spy.mock.calls[0]?.[0] ?? '')
    expect(line).toContain('3 issue(s)')
    // The per-code tally is comma-and-space separated in declaration order, so
    // assert the exact joined breakdown rather than each fragment in isolation.
    expect(line).toContain('BYMAX_CONFIG_INVALID=2, BYMAX_CONFIG_MISSING=1')
    spy.mockRestore()
  })

  it('never echoes a variable name or a received value', () => {
    /**
     * Value-free scenario. The summary must not leak variable names or values,
     * so wiring the hook into a log aggregator can never disclose a secret.
     */
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined)

    logConfigIssues(issues)

    const line = String(spy.mock.calls[0]?.[0] ?? '')
    expect(line).not.toContain('LOG_LEVEL')
    expect(line).not.toContain('DB_CONNECTION_STRING')
    expect(line).not.toContain('invalid value')
    spy.mockRestore()
  })
})
