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

  it('extracts from the header to the end when no footer line is present', () => {
    /**
     * Footer-less scenario. When a report is truncated before its footer,
     * extractReport must still return the block from the header through the last
     * captured line rather than dropping the report entirely.
     */
    const truncated = 'noise\nenvironment validation failed (1 issue)\n  REDIS_URL  missing'

    const extracted = extractReport(truncated)

    expect(extracted).toBe('environment validation failed (1 issue)\n  REDIS_URL  missing')
  })

  it('trims trailing blank lines from the isolated report block', () => {
    /**
     * Trim scenario. A report with no footer and trailing blank lines must be
     * returned without that dangling whitespace, so the terminal block renders
     * cleanly rather than with empty tail lines.
     */
    const extracted = extractReport('environment validation failed (1 issue)\n  VAR bad\n\n   ')

    expect(extracted).toBe('environment validation failed (1 issue)\n  VAR bad')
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

  it('parses a well-formed hook line and rejects malformed object lines', () => {
    /**
     * Hook-parse scenario. extractHookSummary must recover the issue count and
     * codes from the JSON line even when other stdout content surrounds it, and
     * reject an object line missing the numeric count or the array codes. Both
     * the accept and the two reject cases are asserted together so the shape
     * guard cannot be weakened to a constant without a failing assertion here.
     */
    expect(extractHookSummary(`booting\n${HOOK_LINE}\ndone`)).toEqual({
      issueCount: 2,
      codes: ['BYMAX_CONFIG_INVALID', 'BYMAX_CONFIG_MISSING'],
    })
    expect(extractHookSummary('{"unrelated":true}')).toBeUndefined()
    expect(extractHookSummary('{"issueCount":1,"codes":"nope"}')).toBeUndefined()
  })

  it('returns undefined when no hook summary line is present', () => {
    /**
     * Missing-hook scenario. Output without a summary line yields undefined so a
     * run that never triggered the hook reports no issue count.
     */
    expect(extractHookSummary('no json here\n{ not valid json')).toBeUndefined()
  })

  it('ignores an object line whose issueCount is not a number', () => {
    /**
     * Wrong-count-shape scenario. A JSON object line lacking a numeric
     * issueCount is not the hook summary, so extractHookSummary must skip it
     * and report no summary rather than trusting an arbitrary object.
     */
    expect(extractHookSummary('{"unrelated":true}')).toBeUndefined()
  })

  it('ignores an object line whose codes field is not an array', () => {
    /**
     * Wrong-codes-shape scenario. A JSON object with a numeric issueCount but a
     * non-array codes field is still malformed, so it must be rejected rather
     * than yielding a summary with an unusable codes value.
     */
    expect(extractHookSummary('{"issueCount":1,"codes":"nope"}')).toBeUndefined()
  })

  it('parses a hook summary line that carries leading whitespace', () => {
    /**
     * Whitespace scenario. A summary line indented by surrounding output must
     * still be recognized after trimming, so the hook output is recovered even
     * when it is not flush against the line start.
     */
    const summary = extractHookSummary('   {"issueCount":2,"codes":["BYMAX_CONFIG_INVALID"]}')

    expect(summary).toEqual({ issueCount: 2, codes: ['BYMAX_CONFIG_INVALID'] })
  })

  it('rejects an object line whose issueCount is present but not numeric', () => {
    /**
     * Non-numeric-count scenario. A line with a valid codes array but a
     * non-numeric issueCount must still be rejected, isolating the numeric-count
     * half of the shape guard from the array-codes half.
     */
    expect(extractHookSummary('{"issueCount":"three","codes":[]}')).toBeUndefined()
  })

  it('ignores a bare JSON null or number line without throwing', () => {
    /**
     * Non-object-line scenario. A line that parses to a non-object JSON value
     * must be skipped safely, never dereferenced, so scanning stray output can
     * never crash the extractor.
     */
    expect(extractHookSummary('null\n123')).toBeUndefined()
  })

  it('drops entries that are not known issue codes from the parsed summary', () => {
    /**
     * Code-filter scenario. The parsed summary keeps only recognized issue
     * codes, so an unknown code mixed into the array is filtered out while the
     * known one is retained.
     */
    const summary = extractHookSummary('{"issueCount":1,"codes":["BYMAX_CONFIG_MISSING","BOGUS"]}')

    expect(summary).toEqual({ issueCount: 1, codes: ['BYMAX_CONFIG_MISSING'] })
  })
})
