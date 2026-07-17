/**
 * Unit tests for the report extractor.
 *
 * Layer: unit.
 * Goal: prove the pure projections isolate the aggregated report from noise,
 * detect the value-free issue codes, and parse the observability hook summary.
 * Mocks: none; realistic captured-output fixtures drive every case.
 */

import { describe, expect, it } from '@jest/globals'

import {
  detectIssueCodes,
  extractHookSummary,
  extractReport,
  hasAggregatedReport,
} from './report-extractor.js'

/** A realistic aggregated report as the library prints it to stderr. */
const REPORT = [
  'environment validation failed (2 issues)',
  '',
  '  DB_CONNECTION_STRING  invalid format (expected: url)',
  '  AUTH_JWT_SECRET       missing required value',
  '',
  'Fix the variables above and restart the process.',
].join('\n')

/** The value-free JSON line the observability hook writes to stdout. */
const HOOK_LINE = '{"issueCount":2,"codes":["BYMAX_CONFIG_INVALID","BYMAX_CONFIG_MISSING"]}'

describe('report-extractor', () => {
  it('detects the presence of the aggregated report header', () => {
    /**
     * Presence scenario. hasAggregatedReport must recognize the header so the
     * runner can separate a validation failure from an infrastructure failure.
     */
    expect(hasAggregatedReport(REPORT)).toBe(true)
    expect(hasAggregatedReport('some unrelated crash output')).toBe(false)
  })

  it('isolates the report block from surrounding log noise', () => {
    /**
     * Isolation scenario. Given noise before and after, extractReport must return
     * exactly the header-through-footer block so the dashboard renders it cleanly.
     */
    const noisy = `starting probe\n${REPORT}\n    at Object.<anonymous> (/x.js:1:1)`

    const extracted = extractReport(noisy)

    expect(extracted).toBe(REPORT)
  })

  it('returns undefined when no report header is present', () => {
    /**
     * Absent-report scenario. Output without a header yields undefined so a
     * success or infrastructure run carries no fabricated report.
     */
    expect(extractReport('just a stack trace\n  at foo')).toBeUndefined()
  })

  it('detects the distinct issue codes present in combined output', () => {
    /**
     * Detection scenario. detectIssueCodes must return the distinct codes from
     * the hook line, sorted, so the proof compares against the declared codes.
     */
    const combined = `${HOOK_LINE}\n${REPORT}`

    expect(detectIssueCodes(combined)).toEqual(['BYMAX_CONFIG_INVALID', 'BYMAX_CONFIG_MISSING'])
  })

  it('returns no codes when the output carries none', () => {
    /**
     * Clean-output scenario. A successful run's output must yield an empty code
     * list so a success proof does not falsely detect an issue.
     */
    expect(detectIssueCodes('validated cleanly')).toEqual([])
  })

  it('parses the observability hook summary line', () => {
    /**
     * Hook-parse scenario. extractHookSummary must recover the issue count and
     * codes from the JSON line even when other stdout content surrounds it.
     */
    const summary = extractHookSummary(`booting\n${HOOK_LINE}\ndone`)

    expect(summary).toEqual({
      issueCount: 2,
      codes: ['BYMAX_CONFIG_INVALID', 'BYMAX_CONFIG_MISSING'],
    })
  })

  it('returns undefined when no hook summary line is present', () => {
    /**
     * Missing-hook scenario. Output without a summary line yields undefined so a
     * run that never triggered the hook reports no issue count.
     */
    expect(extractHookSummary('no json here\n{ not valid json')).toBeUndefined()
  })
})
