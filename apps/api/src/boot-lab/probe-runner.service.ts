/**
 * @fileoverview The probe runner: it launches one probe at a time against a
 * curated scenario, building the child's environment explicitly from the
 * scenario record so the parent process environment is never inherited, and
 * classifies the captured result into success, a library validation failure, or
 * an infrastructure failure. Single-flight concurrency is enforced with an
 * in-process lock, and a concurrent request is rejected with a typed busy error.
 * @layer Service
 */

import { Inject, Injectable } from '@nestjs/common'

import type { ProbeScenario } from '../../probes/scenarios.js'
import { BootLabBusyError } from './boot-lab.errors.js'
import type { BootLabOptions, ProbeSpawner, ProbeSpawnResult } from './boot-lab.tokens.js'
import { BOOT_LAB_OPTIONS, PROBE_SPAWNER } from './boot-lab.tokens.js'
import { hasAggregatedReport } from './report-extractor.js'

/** How a captured probe run is classified for the dashboard and the proofs. */
export type ProbeOutcome = 'success' | 'validation-failure' | 'infrastructure'

/** The runner's classified result for a single probe launch. */
export interface ProbeRunResult {
  /** The classified outcome of the run. */
  readonly outcome: ProbeOutcome
  /** The process exit code, or `null` when a signal ended the process. */
  readonly exitCode: number | null
  /** The terminating signal, or `null` when the process exited normally. */
  readonly signal: NodeJS.Signals | null
  /** Wall-clock duration of the launch in milliseconds. */
  readonly durationMs: number
  /** Whether the hard timeout force-killed the probe. */
  readonly timedOut: boolean
  /** Everything the probe wrote to stdout. */
  readonly stdout: string
  /** Everything the probe wrote to stderr. */
  readonly stderr: string
}

/**
 * Round a duration to microsecond precision for a stable, readable metric.
 *
 * @param durationMs - The raw millisecond duration.
 * @returns The duration rounded to three decimal places.
 */
export function roundMs(durationMs: number): number {
  return Math.round(durationMs * 1000) / 1000
}

/**
 * Build the child's entire environment from the scenario record alone.
 *
 * The parent process environment is deliberately not spread in, so a probe can
 * never observe a secret the host process holds. This is the isolation the
 * runner guarantees and the unit tests assert.
 *
 * @param scenario - The scenario whose curated source becomes the child env.
 * @returns A fresh record containing only the scenario's variables.
 */
function buildProbeEnv(scenario: ProbeScenario): Record<string, string> {
  return { ...scenario.source }
}

/** Classify a captured spawn result into the run outcome. */
function classifyOutcome(result: ProbeSpawnResult): ProbeOutcome {
  if (result.timedOut) return 'infrastructure'
  if (result.exitCode === 0) return 'success'
  const failedWithReport = result.exitCode !== null && hasAggregatedReport(result.stderr)
  if (failedWithReport) return 'validation-failure'
  return 'infrastructure'
}

/**
 * Runs Boot Lab probes serially with explicit-env isolation and a hard timeout.
 */
@Injectable()
export class ProbeRunnerService {
  /** True while a probe is in flight; enforces single-flight concurrency. */
  private isRunning = false

  public constructor(
    @Inject(PROBE_SPAWNER) private readonly spawner: ProbeSpawner,
    @Inject(BOOT_LAB_OPTIONS) private readonly options: BootLabOptions,
  ) {}

  /**
   * Launch a probe for one scenario and return its classified result.
   *
   * Rejects immediately with {@link BootLabBusyError} when another run is active,
   * so only one child process exists at a time. The child receives an explicit,
   * scenario-only environment and is force-killed if it overruns the timeout.
   *
   * @param scenario - The curated scenario to run.
   * @returns The classified run result with captured output and duration.
   * @throws BootLabBusyError when a run is already in progress.
   */
  public async run(scenario: ProbeScenario): Promise<ProbeRunResult> {
    if (this.isRunning) throw new BootLabBusyError()
    this.isRunning = true
    const startedAt = performance.now()
    try {
      const spawnResult = await this.spawner.spawn({
        command: this.options.nodeExecPath,
        args: [this.options.probeScriptPath, scenario.id],
        env: buildProbeEnv(scenario),
        timeoutMs: this.options.timeoutMs,
      })
      return {
        outcome: classifyOutcome(spawnResult),
        exitCode: spawnResult.exitCode,
        signal: spawnResult.signal,
        durationMs: roundMs(performance.now() - startedAt),
        timedOut: spawnResult.timedOut,
        stdout: spawnResult.stdout,
        stderr: spawnResult.stderr,
      }
    } finally {
      this.isRunning = false
    }
  }
}
