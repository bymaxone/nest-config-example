/**
 * Unit tests for ProbeRunnerService.
 *
 * Layer: unit.
 * Goal: prove the runner builds an explicit, parent-free child environment,
 * classifies success, validation, and infrastructure outcomes, and enforces
 * single-flight concurrency with a typed busy rejection.
 * Mocks: the child-process spawner seam is a deterministic fake.
 */

import { describe, expect, it } from '@jest/globals'

import { getScenario } from '../../probes/scenarios.js'
import type { ProbeScenario } from '../../probes/scenarios.js'
import { BootLabBusyError } from './boot-lab.errors.js'
import type {
  BootLabOptions,
  ProbeSpawner,
  ProbeSpawnInput,
  ProbeSpawnResult,
} from './boot-lab.tokens.js'
import { ProbeRunnerService } from './probe-runner.service.js'

/** Fixed runner options pointing at placeholder paths the fake never launches. */
const OPTIONS: BootLabOptions = {
  nodeExecPath: '/usr/bin/node',
  probeScriptPath: '/dist/probes/boot-probe.js',
  timeoutMs: 5000,
  historyLimit: 50,
}

/** A spawner that records its input and returns a preset result. */
class PresetSpawner implements ProbeSpawner {
  public lastInput: ProbeSpawnInput | undefined
  public calls = 0

  public constructor(private readonly result: ProbeSpawnResult) {}

  public spawn(input: ProbeSpawnInput): Promise<ProbeSpawnResult> {
    this.lastInput = input
    this.calls += 1
    return Promise.resolve(this.result)
  }
}

/** Build a spawn result, defaulting to a clean success. */
function spawnResult(overrides: Partial<ProbeSpawnResult> = {}): ProbeSpawnResult {
  return { exitCode: 0, signal: null, stdout: '', stderr: '', timedOut: false, ...overrides }
}

/** Resolve a real registry scenario for a test, failing loudly when absent. */
function scenario(id: string): ProbeScenario {
  const found = getScenario(id)
  if (found === undefined) throw new Error(`missing test scenario: ${id}`)
  return found
}

describe('ProbeRunnerService', () => {
  it('classifies a zero exit as success', async () => {
    /**
     * Success scenario. A probe that exits zero must be classified success, the
     * outcome the valid scenario relies on.
     */
    const runner = new ProbeRunnerService(new PresetSpawner(spawnResult()), OPTIONS)

    const result = await runner.run(scenario('valid'))

    expect(result.outcome).toBe('success')
    expect(result.exitCode).toBe(0)
  })

  it('classifies a non-zero exit with an aggregated report as a validation failure', async () => {
    /**
     * Validation scenario. A non-zero exit whose stderr carries the library
     * report must be classified as a validation failure, never infrastructure.
     */
    const stderr =
      'environment validation failed (1 issue)\n\n  AUTH_JWT_SECRET  missing required value\n'
    const runner = new ProbeRunnerService(
      new PresetSpawner(spawnResult({ exitCode: 1, stderr })),
      OPTIONS,
    )

    const result = await runner.run(scenario('missing-required'))

    expect(result.outcome).toBe('validation-failure')
  })

  it('classifies a timeout as infrastructure', async () => {
    /**
     * Timeout scenario. A force-killed probe must be classified infrastructure
     * so a hung process is never mislabeled as library validation behavior.
     */
    const runner = new ProbeRunnerService(
      new PresetSpawner(spawnResult({ exitCode: null, signal: 'SIGKILL', timedOut: true })),
      OPTIONS,
    )

    const result = await runner.run(scenario('valid'))

    expect(result.outcome).toBe('infrastructure')
    expect(result.timedOut).toBe(true)
  })

  it('classifies a non-zero exit without a report as infrastructure', async () => {
    /**
     * Infrastructure scenario. A crash that exits non-zero but prints no report
     * is an infrastructure failure, distinct from a validation failure.
     */
    const runner = new ProbeRunnerService(
      new PresetSpawner(spawnResult({ exitCode: 1, stderr: 'unexpected crash' })),
      OPTIONS,
    )

    const result = await runner.run(scenario('valid'))

    expect(result.outcome).toBe('infrastructure')
  })

  it('builds the child environment from the scenario alone, never the parent env', async () => {
    /**
     * Isolation scenario. The child env must equal the scenario source exactly
     * and must not carry a variable present only on the parent process, proving
     * the probe never inherits the host environment.
     */
    process.env.BOOT_LAB_PARENT_ONLY = 'must-not-leak'
    const spawner = new PresetSpawner(spawnResult())
    const runner = new ProbeRunnerService(spawner, OPTIONS)
    const target = scenario('valid')

    try {
      await runner.run(target)
    } finally {
      delete process.env.BOOT_LAB_PARENT_ONLY
    }

    expect(spawner.lastInput?.env).toEqual({ ...target.source })
    expect(spawner.lastInput?.env).not.toHaveProperty('BOOT_LAB_PARENT_ONLY')
  })

  it('launches the configured node executable with the probe path and scenario id', async () => {
    /**
     * Command scenario. The runner must invoke the configured node binary with
     * the compiled probe path and the scenario id, the argv the probe reads.
     */
    const spawner = new PresetSpawner(spawnResult())
    const runner = new ProbeRunnerService(spawner, OPTIONS)

    await runner.run(scenario('valid'))

    expect(spawner.lastInput?.command).toBe(OPTIONS.nodeExecPath)
    expect(spawner.lastInput?.args).toEqual([OPTIONS.probeScriptPath, 'valid'])
  })

  it('rejects a concurrent run with a typed busy error', async () => {
    /**
     * Single-flight scenario. While one probe is in flight, a second request
     * must reject with BootLabBusyError and never start a second child process.
     */
    let release: ((result: ProbeSpawnResult) => void) | undefined
    const pending = new Promise<ProbeSpawnResult>((resolve) => (release = resolve))
    let calls = 0
    const spawner: ProbeSpawner = {
      spawn: (input: ProbeSpawnInput): Promise<ProbeSpawnResult> => {
        void input
        calls += 1
        return pending
      },
    }
    const runner = new ProbeRunnerService(spawner, OPTIONS)

    const first = runner.run(scenario('valid'))
    await expect(runner.run(scenario('valid'))).rejects.toBeInstanceOf(BootLabBusyError)
    release?.(spawnResult())
    await first

    expect(calls).toBe(1)
  })

  it('releases the lock so a later run succeeds', async () => {
    /**
     * Lock-release scenario. After a run completes, the runner must accept the
     * next run, proving the single-flight lock is cleared on every path.
     */
    const runner = new ProbeRunnerService(new PresetSpawner(spawnResult()), OPTIONS)

    await runner.run(scenario('valid'))
    const second = await runner.run(scenario('valid'))

    expect(second.outcome).toBe('success')
  })
})
