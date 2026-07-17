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
    const view = toScenarioView(scenario('secret-never-echoed'))

    expect(view).not.toHaveProperty('source')
    expect(view.plantsSecret).toBe(true)
    expect(JSON.stringify(view)).not.toContain(PLANTED_SECRET_MARKER)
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
})
