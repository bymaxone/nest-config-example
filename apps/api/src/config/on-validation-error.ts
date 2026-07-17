/**
 * @fileoverview The observability hook wired into the config module. It runs
 * once, immediately before the library throws the aggregated validation error,
 * and emits a concise value-free summary (issue count and a tally by code). It
 * cannot suppress the failure: the process still exits before binding a port.
 * Variable names and raw values are deliberately omitted here; the library's
 * own thrown report already lists the offending variable names value-free.
 * @layer Config
 */

import type { ConfigIssue, ConfigIssueCode } from '@bymax-one/nest-config'

/**
 * Log a value-free summary of the collected configuration issues.
 *
 * Emits only the total count and a per-code tally, never a variable name or a
 * received value, so wiring this hook into a log aggregator can never leak a
 * secret. Invoked as the `onValidationError` observability hook; the aggregated
 * error is thrown regardless of what this function does.
 *
 * @param issues - The structured, value-free issue list the library collected.
 */
export function logConfigIssues(issues: ReadonlyArray<ConfigIssue>): void {
  const tally = new Map<ConfigIssueCode, number>()
  for (const issue of issues) {
    tally.set(issue.code, (tally.get(issue.code) ?? 0) + 1)
  }
  const breakdown = [...tally.entries()].map(([code, count]) => `${code}=${count}`).join(', ')
  console.error(`configuration validation failed: ${issues.length} issue(s) [${breakdown}]`)
}
