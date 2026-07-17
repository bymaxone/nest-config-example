/**
 * @fileoverview Pure projections from the internal scenario registry and stored
 * runs to the shapes the HTTP surface returns. The scenario view exposes public
 * metadata only and never the source record or a planted secret value; the run
 * view attaches the extracted report, the detected value-free issue codes, and
 * the machine-checked proofs (expected codes matched, planted secret absent).
 * These functions are stateless and never mutate their inputs.
 * @layer Utility
 */

import type { ProbeIssueCode, ProbeScenario } from '../../probes/scenarios.js'
import type { ProbeOutcome } from './probe-runner.service.js'
import { detectIssueCodes, extractHookSummary, extractReport } from './report-extractor.js'
import type { ProbeRun } from './run-store.service.js'

/** Public, value-free expected-outcome metadata for a scenario. */
export interface ScenarioExpectationView {
  /** The exit classification the scenario declares. */
  readonly exitClass: ProbeScenario['expected']['exitClass']
  /** The distinct issue codes the scenario declares. */
  readonly issueCodes: readonly ProbeIssueCode[]
  /** The declared aggregated issue count, when the scenario pins one. */
  readonly issueCount?: number | undefined
}

/** Public metadata for one scenario; never includes its source or secret value. */
export interface ScenarioView {
  /** Stable scenario id used to trigger a run. */
  readonly id: string
  /** Short human-readable title. */
  readonly title: string
  /** What the scenario demonstrates. */
  readonly description: string
  /** Whether the scenario runs in strict unknown-key mode. */
  readonly strict: boolean
  /** The declared expected outcome. */
  readonly expected: ScenarioExpectationView
  /** Whether the scenario plants a secret (the value itself is never exposed). */
  readonly plantsSecret: boolean
}

/** The machine-checked proofs attached to a completed run. */
export interface RunProofs {
  /** Whether the detected codes exactly match the scenario's declared codes. */
  readonly expectedCodesMatched: boolean
  /** Whether the planted secret was absent from the output; set only when one is planted. */
  readonly plantedSecretAbsent?: boolean | undefined
}

/** The response shape for a single Boot Lab run. */
export interface BootLabRunView {
  /** The stored run id. */
  readonly id: string
  /** The scenario the run exercised. */
  readonly scenarioId: string
  /** ISO-8601 timestamp of when the run was recorded. */
  readonly startedAt: string
  /** The classified outcome. */
  readonly outcome: ProbeOutcome
  /** The process exit code, or `null` when a signal ended the process. */
  readonly exitCode: number | null
  /** Wall-clock duration in milliseconds. */
  readonly durationMs: number
  /** Whether the hard timeout force-killed the probe. */
  readonly timedOut: boolean
  /** The value-free issue codes detected in the captured output. */
  readonly detectedCodes: readonly ProbeIssueCode[]
  /** The isolated aggregated report, when the run produced one. */
  readonly reportText?: string | undefined
  /** The issue count the observability hook reported, when it fired. */
  readonly issueCount?: number | undefined
  /** The machine-checked proofs for the run. */
  readonly proofs: RunProofs
}

/** Structural equality for two ordered code lists. */
function codesEqual(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((code, index) => code === right[index])
}

/**
 * Project a registry scenario to its public, value-free view.
 *
 * @param scenario - The internal scenario record.
 * @returns Public metadata safe to serve; source and secret value are omitted.
 */
export function toScenarioView(scenario: ProbeScenario): ScenarioView {
  return {
    id: scenario.id,
    title: scenario.title,
    description: scenario.description,
    strict: scenario.strict,
    expected: {
      exitClass: scenario.expected.exitClass,
      issueCodes: scenario.expected.issueCodes,
      issueCount: scenario.expected.issueCount,
    },
    plantsSecret: scenario.expected.plantedSecret !== undefined,
  }
}

/** Compute the proofs for a run against its scenario's declared expectation. */
function computeProofs(
  scenario: ProbeScenario,
  detectedCodes: readonly ProbeIssueCode[],
  combinedOutput: string,
): RunProofs {
  const expectedCodes = [...scenario.expected.issueCodes].sort()
  const expectedCodesMatched = codesEqual(detectedCodes, expectedCodes)
  const { plantedSecret } = scenario.expected
  if (plantedSecret === undefined) return { expectedCodesMatched }
  return { expectedCodesMatched, plantedSecretAbsent: !combinedOutput.includes(plantedSecret) }
}

/**
 * Project a stored run to its response view, computing report, codes, and proofs.
 *
 * The report is isolated from stderr, the issue codes are detected across the
 * combined output, and the proofs are derived from the scenario's declared
 * expectation, so the view is a pure function of the captured run.
 *
 * @param run - The stored run.
 * @param scenario - The scenario the run exercised.
 * @returns The response view with extracted report, codes, and proofs.
 */
export function toRunView(run: ProbeRun, scenario: ProbeScenario): BootLabRunView {
  const combinedOutput = `${run.result.stdout}\n${run.result.stderr}`
  const detectedCodes = detectIssueCodes(combinedOutput)
  const hookSummary = extractHookSummary(run.result.stdout)
  return {
    id: run.id,
    scenarioId: run.scenarioId,
    startedAt: run.startedAt,
    outcome: run.result.outcome,
    exitCode: run.result.exitCode,
    durationMs: run.result.durationMs,
    timedOut: run.result.timedOut,
    detectedCodes,
    reportText: extractReport(run.result.stderr),
    issueCount: hookSummary?.issueCount,
    proofs: computeProofs(scenario, detectedCodes, combinedOutput),
  }
}
