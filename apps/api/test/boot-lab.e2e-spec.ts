/**
 * Registry-driven Boot Lab spawn e2e.
 *
 * Layer: e2e.
 * Goal: build the app once, then run every curated scenario through a real probe
 * child process and assert its declared exit class, issue codes, aggregated
 * count, planted-secret absence, and observability-hook capture, so the
 * demonstration is proven continuously and cannot silently rot.
 * Mocks: none; probes are real short-lived processes, run strictly serially.
 */

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { beforeAll, describe, expect, it } from '@jest/globals'

import { getScenario, SCENARIOS } from '../probes/scenarios.js'
import { NodeProbeSpawner } from '../src/boot-lab/node-probe-spawner.js'
import {
  detectIssueCodes,
  extractHookSummary,
  extractReport,
} from '../src/boot-lab/report-extractor.js'

const execFileAsync = promisify(execFile)
const require = createRequire(import.meta.url)

/** The api directory, resolved from this test file's location. */
const API_DIR = fileURLToPath(new URL('..', import.meta.url))

/** The compiled probe entrypoint produced by the app build. */
const PROBE_SCRIPT = fileURLToPath(new URL('../dist/probes/boot-probe.js', import.meta.url))

/** Generous per-probe timeout; a probe bootstraps and exits in well under this. */
const PROBE_TIMEOUT_MS = 20_000

const spawner = new NodeProbeSpawner()

/** Spawn one probe with the scenario's source as its entire environment. */
async function runProbe(
  scenarioId: string,
  source: Readonly<Record<string, string>>,
): Promise<{ exitCode: number | null; stdout: string; stderr: string; combined: string }> {
  const result = await spawner.spawn({
    command: process.execPath,
    args: [PROBE_SCRIPT, scenarioId],
    env: source,
    timeoutMs: PROBE_TIMEOUT_MS,
  })
  return {
    exitCode: result.exitCode,
    stdout: result.stdout,
    stderr: result.stderr,
    combined: `${result.stdout}\n${result.stderr}`,
  }
}

describe('Boot Lab scenarios (e2e)', () => {
  beforeAll(async () => {
    await execFileAsync(
      process.execPath,
      [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json'],
      {
        cwd: API_DIR,
      },
    )
    expect(existsSync(PROBE_SCRIPT)).toBe(true)
  }, 120_000)

  for (const scenario of SCENARIOS) {
    it(
      `runs scenario "${scenario.id}" to its declared outcome`,
      async () => {
        /**
         * Scenario-driven proof. Spawns the real probe for this scenario and
         * asserts the declared exit class and issue codes, the aggregated issue
         * count when pinned, and the planted secret's absence when one is planted,
         * so every registry entry is exercised end to end.
         */
        const run = await runProbe(scenario.id, scenario.source)

        if (scenario.expected.exitClass === 'success') {
          expect(run.exitCode).toBe(0)
        } else {
          expect(run.exitCode).not.toBe(0)
          expect(detectIssueCodes(run.combined)).toEqual([...scenario.expected.issueCodes].sort())
        }

        if (scenario.expected.issueCount !== undefined) {
          expect(extractHookSummary(run.stdout)?.issueCount).toBe(scenario.expected.issueCount)
        }

        if (scenario.expected.plantedSecret !== undefined) {
          expect(run.combined).not.toContain(scenario.expected.plantedSecret)
        }
      },
      PROBE_TIMEOUT_MS + 5_000,
    )
  }

  it(
    'names the legacy variable in the report, never the derived name',
    async () => {
      /**
       * Legacy-mapping proof. The report for a legacy-named leaf must name
       * DB_CONNECTION_STRING and never the derived DATABASE_URL, proving the
       * report reflects the resolved variable name after the meta override.
       */
      const scenario = getScenario('legacy-mapping')
      if (scenario === undefined) throw new Error('missing legacy-mapping scenario')
      const run = await runProbe(scenario.id, scenario.source)

      const report = extractReport(run.stderr)
      expect(report).toContain('DB_CONNECTION_STRING')
      expect(report).not.toContain('DATABASE_URL')
    },
    PROBE_TIMEOUT_MS + 5_000,
  )

  it(
    'captures the observability hook line while still failing the boot',
    async () => {
      /**
       * Hook-observability proof. The hook must emit its value-free JSON summary
       * to stdout and the probe must still exit non-zero, proving the hook
       * observes the failure without suppressing it.
       */
      const scenario = getScenario('hook-observability')
      if (scenario === undefined) throw new Error('missing hook-observability scenario')
      const run = await runProbe(scenario.id, scenario.source)

      expect(extractHookSummary(run.stdout)).toBeDefined()
      expect(run.exitCode).not.toBe(0)
    },
    PROBE_TIMEOUT_MS + 5_000,
  )
})
