/**
 * Unit tests for ProbeRunnerService.
 *
 * Layer: unit.
 * Goal: prove the runner builds an explicit, parent-free child environment,
 * classifies success, validation, and infrastructure outcomes, and enforces
 * single-flight concurrency with a typed busy rejection.
 * Mocks: the child-process spawner seam is a deterministic fake.
 */

import { afterEach, describe, expect, it, jest } from '@jest/globals'

import { getScenario } from '../../probes/scenarios.js'
import type { ProbeScenario } from '../../probes/scenarios.js'
import { BootLabBusyError } from './boot-lab.errors.js'
import type {
  BootLabOptions,
  ProbeSpawner,
  ProbeSpawnInput,
  ProbeSpawnResult,
} from './boot-lab.tokens.js'
import { ProbeRunnerService, roundMs } from './probe-runner.service.js'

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

afterEach(() => {
  jest.restoreAllMocks()
})

describe('roundMs', () => {
  it('rounds a duration to three decimal places', () => {
    /**
     * Rounding scenario. The helper rounds to microsecond precision, so both the
     * scale factor and the rounding are pinned against a mis-scaled mutation.
     */
    expect(roundMs(1.23456)).toBe(1.235)
    expect(roundMs(0)).toBe(0)
    expect(roundMs(2)).toBe(2)
  })
})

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

  it('splits non-zero exits by whether stderr carries the aggregated report', async () => {
    /**
     * Report-vs-crash scenario. Both branches of the validation-failure guard are
     * asserted in one test: a non-zero exit whose stderr carries the library
     * report is a validation failure, while the same non-zero exit without the
     * report is infrastructure. Keeping both assertions together pins the guard
     * so neither branch can be widened to a constant.
     */
    const withReport =
      'environment validation failed (1 issue)\n\n  AUTH_JWT_SECRET  missing required value\n'
    const reported = await new ProbeRunnerService(
      new PresetSpawner(spawnResult({ exitCode: 1, stderr: withReport })),
      OPTIONS,
    ).run(scenario('missing-required'))
    const crashed = await new ProbeRunnerService(
      new PresetSpawner(spawnResult({ exitCode: 1, stderr: 'segfault, no report here' })),
      OPTIONS,
    ).run(scenario('missing-required'))

    expect(reported.outcome).toBe('validation-failure')
    expect(crashed.outcome).toBe('infrastructure')
  })

  it('treats a signal-killed probe as infrastructure even when it printed a report', async () => {
    /**
     * Signal-kill scenario. A probe ended by a signal has a null exit code, so
     * even if a partial report reached stderr the run is infrastructure, not a
     * validation failure: the null-exit guard must hold rather than trusting the
     * report alone.
     */
    const result = await new ProbeRunnerService(
      new PresetSpawner(
        spawnResult({
          exitCode: null,
          signal: 'SIGSEGV',
          stderr: 'environment validation failed (1 issue)',
        }),
      ),
      OPTIONS,
    ).run(scenario('missing-required'))

    expect(result.outcome).toBe('infrastructure')
  })

  it('prioritizes the timeout classification over a zero exit code', async () => {
    /**
     * Timeout-precedence scenario. A result flagged timed out must classify as
     * infrastructure even when the exit code is zero, so the timeout guard is
     * never skipped in favor of the success branch.
     */
    const runner = new ProbeRunnerService(
      new PresetSpawner(spawnResult({ exitCode: 0, timedOut: true })),
      OPTIONS,
    )

    expect((await runner.run(scenario('valid'))).outcome).toBe('infrastructure')
  })

  it('records the elapsed time as the difference between the two clock reads', async () => {
    /**
     * Duration scenario. With the clock pinned so the run starts at 1000ms and
     * ends at 1005ms, the recorded duration must be exactly the 5ms difference:
     * adding the timestamps instead of subtracting would report 2005ms, and a
     * mis-scaled rounding would not land on 5.
     */
    const nowSpy = jest.spyOn(performance, 'now')
    nowSpy.mockReturnValueOnce(1000)
    nowSpy.mockReturnValueOnce(1005)
    const runner = new ProbeRunnerService(new PresetSpawner(spawnResult()), OPTIONS)

    const result = await runner.run(scenario('valid'))

    expect(result.durationMs).toBe(5)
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
     * Isolation scenario. The runner must hand the spawner exactly the scenario
     * source as the child env; a strict deep-equality proves no extra variable
     * (such as an inherited host one) is ever forwarded.
     */
    const spawner = new PresetSpawner(spawnResult())
    const runner = new ProbeRunnerService(spawner, OPTIONS)
    const target = scenario('valid')

    await runner.run(target)

    expect(spawner.lastInput?.env).toEqual({ ...target.source })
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
