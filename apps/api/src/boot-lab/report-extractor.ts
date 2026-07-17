/**
 * @fileoverview Pure projections over a probe's captured output. These functions
 * isolate the library's aggregated report from surrounding process noise, detect
 * which value-free issue codes the run surfaced, and parse the single JSON
 * summary line the observability hook emits. They hold no state and never mutate
 * their input, so the runner and the controller can call them freely on stored
 * runs without side effects.
 * @layer Utility
 */

import type { ProbeIssueCode } from '../../probes/scenarios.js'

/** First line of the library's aggregated validation report. */
export const REPORT_HEADER = 'environment validation failed'

/** Last line of the library's aggregated validation report. */
export const REPORT_FOOTER = 'Fix the variables above and restart the process.'

// The issue codes the library can attach, used to scan captured output. The
// list is deliberately not in alphabetical order: detectIssueCodes scans in this
// order and then sorts, so a detected set is always returned in a stable
// alphabetical order regardless of the scan order kept here.
const KNOWN_ISSUE_CODES: readonly ProbeIssueCode[] = [
  'BYMAX_CONFIG_MISSING',
  'BYMAX_CONFIG_INVALID',
  'BYMAX_CONFIG_UNKNOWN_KEY',
]

/** The shape of the value-free summary line emitted by the observability hook. */
export interface HookSummary {
  /** The total number of aggregated issues the hook observed. */
  readonly issueCount: number
  /** The distinct issue codes the hook observed. */
  readonly codes: readonly ProbeIssueCode[]
}

/**
 * Report whether captured output contains the library's aggregated report.
 *
 * Used to distinguish a genuine validation failure from an infrastructure
 * failure that merely exited non-zero without producing a report.
 *
 * @param text - Captured stderr (or any text) to inspect.
 * @returns True when the report header is present.
 */
export function hasAggregatedReport(text: string): boolean {
  return text.includes(REPORT_HEADER)
}

/**
 * Isolate the aggregated report block from noisy captured output.
 *
 * Tolerant of arbitrary lines before or after the report: it returns the slice
 * from the header line through the footer line inclusive, or from the header to
 * the end when no footer is present.
 *
 * @param output - The captured text expected to contain the report.
 * @returns The isolated report block, or `undefined` when no header is found.
 */
export function extractReport(output: string): string | undefined {
  const lines = output.split('\n')
  const start = lines.findIndex((line) => line.includes(REPORT_HEADER))
  if (start === -1) return undefined
  const footerOffset = lines.slice(start).findIndex((line) => line.includes(REPORT_FOOTER))
  const end = footerOffset === -1 ? lines.length : start + footerOffset + 1
  return lines.slice(start, end).join('\n').trim()
}

/**
 * Detect which value-free issue codes appear in captured output.
 *
 * Scans for each known code as a substring, so the codes emitted by the
 * observability hook are recovered without parsing the free-text report.
 *
 * @param output - The combined captured output to scan.
 * @returns The distinct detected codes, sorted for stable equality.
 */
export function detectIssueCodes(output: string): ProbeIssueCode[] {
  return KNOWN_ISSUE_CODES.filter((code) => output.includes(code)).sort()
}

/** Narrow an unknown value to the known-issue-code union. */
function isIssueCode(value: unknown): value is ProbeIssueCode {
  // The `typeof value === 'string'` guard is required only to narrow `unknown`
  // to `string` for `.includes`; at runtime it is redundant, since a string
  // array's `includes` can never match a non-string. Dropping it therefore
  // yields identical results, so that mutant is equivalent.
  // Stryker disable next-line ConditionalExpression: equivalent, the type guard is redundant with includes at runtime
  return typeof value === 'string' && (KNOWN_ISSUE_CODES as readonly string[]).includes(value)
}

/** Parse one candidate line into a hook summary, or `undefined` on any mismatch. */
function parseHookLine(line: string): HookSummary | undefined {
  const trimmed = line.trim()
  // Only object-shaped lines can be the summary; a leading brace guarantees a
  // successful parse yields a non-null object, so the shape checks below only
  // need to validate the two summary fields.
  if (!trimmed.startsWith('{')) return undefined
  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(trimmed) as Record<string, unknown>
  } catch {
    return undefined
  }
  // The two summary fields are validated with separate guards, which also narrow
  // `issueCount` to a number and `codes` to an array for the return below.
  if (typeof parsed.issueCount !== 'number') return undefined
  if (!Array.isArray(parsed.codes)) return undefined
  return { issueCount: parsed.issueCount, codes: parsed.codes.filter(isIssueCode) }
}

/**
 * Parse the single JSON summary line the observability hook emitted.
 *
 * Scans each line for the first that parses to a summary shape, so the hook
 * output is recovered even when interleaved with other stdout content.
 *
 * @param output - The captured output that may contain the hook line.
 * @returns The parsed summary, or `undefined` when no summary line is present.
 */
export function extractHookSummary(output: string): HookSummary | undefined {
  for (const line of output.split('\n')) {
    const summary = parseHookLine(line)
    if (summary !== undefined) return summary
  }
  return undefined
}
