/**
 * Unit tests for the Boot Lab view mappers.
 *
 * Layer: unit.
 * Goal: prove the scenario view hides the source and secret value, and the run
 * view computes the report, detected codes, and machine-checked proofs.
 * Mocks: none; registry scenarios and hand-built runs drive every case.
 */

import { describe, expect, it } from '@jest/globals'

import { getScenario, PLANTED_SECRET_MARKER } from '../../probes/scenarios.js'
import type { ProbeScenario } from '../../probes/scenarios.js'
import { toRunView, toScenarioView } from './boot-lab.views.js'
import type { ProbeRunResult } from './probe-runner.service.js'
import type { ProbeRun } from './run-store.service.js'

/** Resolve a registry scenario or fail the test loudly. */
function scenario(id: string): ProbeScenario {
  const found = getScenario(id)
  if (found === undefined) throw new Error(`missing test scenario: ${id}`)
  return found
}

/** Wrap a result into a stored run with fixed id and timestamp. */
function buildRun(scenarioId: string, result: ProbeRunResult): ProbeRun {
  return { id: 'run-1', scenarioId, startedAt: '2026-07-17T00:00:00.000Z', result }
}

describe('toScenarioView', () => {
  it('exposes public metadata without the source or the secret value', () => {
    /**
     * Public-metadata scenario. The scenario view must carry id, title, and the
     * expected block but never the source record, and must flag a planted secret
     * without revealing its value.
     */
    const source = scenario('secret-never-echoed')
    const view = toScenarioView(source)

    expect(view).not.toHaveProperty('source')
    expect(view.plantsSecret).toBe(true)
    expect(JSON.stringify(view)).not.toContain(PLANTED_SECRET_MARKER)
    // The expected block must carry the scenario's declared outcome verbatim,
    // not collapse to an empty object.
    expect(view.expected.exitClass).toBe(source.expected.exitClass)
    expect(view.expected.issueCodes).toEqual(source.expected.issueCodes)
  })

  it('reports plantsSecret false for a scenario without a planted secret', () => {
    /**
     * Non-secret scenario. A scenario that plants nothing must report
     * plantsSecret false so the dashboard shows the proof chip only where due.
     */
    expect(toScenarioView(scenario('valid')).plantsSecret).toBe(false)
  })
})

describe('toRunView', () => {
  it('computes the report, codes, and proofs for a validation failure', () => {
    /**
     * Validation-view scenario. A failing run must expose the isolated report,
     * the detected codes, the hook issue count, and both proofs, with the planted
     * secret proven absent from the captured output.
     */
    const stdout = '{"issueCount":1,"codes":["BYMAX_CONFIG_INVALID"]}'
    const stderr =
      'environment validation failed (1 issue)\n\n  AUTH_JWT_SECRET  too short (expected: string, minimum 32 characters)\n\nFix the variables above and restart the process.'
    const result: ProbeRunResult = {
      outcome: 'validation-failure',
      exitCode: 1,
      signal: null,
      durationMs: 5,
      timedOut: false,
      stdout,
      stderr,
    }

    const view = toRunView(buildRun('secret-never-echoed', result), scenario('secret-never-echoed'))

    expect(view.detectedCodes).toEqual(['BYMAX_CONFIG_INVALID'])
    expect(view.issueCount).toBe(1)
    expect(view.reportText).toContain('AUTH_JWT_SECRET')
    expect(view.proofs).toEqual({ expectedCodesMatched: true, plantedSecretAbsent: true })
  })

  it('omits the report and secret proof for a clean success', () => {
    /**
     * Success-view scenario. A clean run must carry no report and no
     * planted-secret proof, while the expected-codes proof still holds for the
     * empty declared code list.
     */
    const result: ProbeRunResult = {
      outcome: 'success',
      exitCode: 0,
      signal: null,
      durationMs: 3,
      timedOut: false,
      stdout: '',
      stderr: '',
    }

    const view = toRunView(buildRun('valid', result), scenario('valid'))

    expect(view.reportText).toBeUndefined()
    expect(view.detectedCodes).toEqual([])
    expect(view.proofs).toEqual({ expectedCodesMatched: true })
  })

  /** A captured result carrying the given combined output, defaulting to a failure. */
  function resultWith(stderr: string): ProbeRunResult {
    return {
      outcome: 'validation-failure',
      exitCode: 1,
      signal: null,
      durationMs: 2,
      timedOut: false,
      stdout: '',
      stderr,
    }
  }

  it('reports expectedCodesMatched false when the detected codes differ in content', () => {
    /**
     * Content-mismatch scenario. A run that surfaces a different code than the
     * scenario declares, even at the same list length, must fail the
     * expected-codes proof, protecting the element-wise comparison.
     */
    const view = toRunView(
      buildRun('missing-required', resultWith('BYMAX_CONFIG_INVALID')),
      scenario('missing-required'),
    )

    expect(view.detectedCodes).toEqual(['BYMAX_CONFIG_INVALID'])
    expect(view.proofs.expectedCodesMatched).toBe(false)
  })

  it('reports expectedCodesMatched false when the detected code list length differs', () => {
    /**
     * Length-mismatch scenario. A run that surfaces no codes while the scenario
     * declares one must fail the proof, protecting the length comparison from
     * being weakened to an OR.
     */
    const view = toRunView(
      buildRun('missing-required', resultWith('')),
      scenario('missing-required'),
    )

    expect(view.detectedCodes).toEqual([])
    expect(view.proofs.expectedCodesMatched).toBe(false)
  })

  it('sorts the declared codes before comparing, matching out-of-order declarations', () => {
    /**
     * Sort scenario. A scenario declaring two codes out of alphabetical order
     * must still match a run that detects them (detection is always sorted), so
     * the declared list is sorted before the element-wise comparison.
     */
    const base = scenario('missing-required')
    const unsorted: ProbeScenario = {
      ...base,
      expected: {
        ...base.expected,
        issueCodes: ['BYMAX_CONFIG_UNKNOWN_KEY', 'BYMAX_CONFIG_INVALID'],
      },
    }
    const stderr = 'BYMAX_CONFIG_INVALID and BYMAX_CONFIG_UNKNOWN_KEY both present'

    const view = toRunView(buildRun('fake-unsorted', resultWith(stderr)), unsorted)

    expect(view.detectedCodes).toEqual(['BYMAX_CONFIG_INVALID', 'BYMAX_CONFIG_UNKNOWN_KEY'])
    expect(view.proofs.expectedCodesMatched).toBe(true)
  })
})
