/**
 * Unit tests for BootLabService.
 *
 * Layer: unit.
 * Goal: prove the orchestrator runs a scenario end to end, records it, maps an
 * unknown scenario to 404 and a busy runner to 409, and fetches recorded runs.
 * Mocks: the child-process spawner seam is a deterministic fake.
 */

import { ConflictException, NotFoundException } from '@nestjs/common'
import { describe, expect, it } from '@jest/globals'

import { SCENARIOS } from '../../probes/scenarios.js'
import { BootLabService } from './boot-lab.service.js'
import type {
  BootLabOptions,
  ProbeSpawner,
  ProbeSpawnInput,
  ProbeSpawnResult,
} from './boot-lab.tokens.js'
import { ProbeRunnerService } from './probe-runner.service.js'
import { RunStoreService } from './run-store.service.js'

/** Fixed options; the fake spawner never launches a real process. */
const OPTIONS: BootLabOptions = {
  nodeExecPath: '/usr/bin/node',
  probeScriptPath: '/dist/probes/boot-probe.js',
  timeoutMs: 5000,
  historyLimit: 50,
}

/** Build a spawn result defaulting to a clean success. */
function spawnResult(overrides: Partial<ProbeSpawnResult> = {}): ProbeSpawnResult {
  return { exitCode: 0, signal: null, stdout: '', stderr: '', timedOut: false, ...overrides }
}

/** A spawner that resolves with a fixed preset result. */
function presetSpawner(result: ProbeSpawnResult): ProbeSpawner {
  return {
    spawn: (input: ProbeSpawnInput): Promise<ProbeSpawnResult> => {
      void input
      return Promise.resolve(result)
    },
  }
}

/** Wire the service over a real runner and store with the given spawner. */
function buildService(spawner: ProbeSpawner): { service: BootLabService; store: RunStoreService } {
  const store = new RunStoreService(OPTIONS)
  const runner = new ProbeRunnerService(spawner, OPTIONS)
  return { service: new BootLabService(runner, store), store }
}

describe('BootLabService', () => {
  it('lists every registered scenario as value-free metadata', () => {
    /**
     * Registry scenario. listScenarios must project the whole registry, in
     * order, to public views so the dashboard can render the scenario picker
     * without touching a probe.
     */
    const { service } = buildService(presetSpawner(spawnResult()))

    const views = service.listScenarios()

    expect(views).toHaveLength(SCENARIOS.length)
    expect(views.map((view) => view.id)).toEqual(SCENARIOS.map((scenario) => scenario.id))
  })

  it('rethrows a non-busy runner failure unchanged', async () => {
    /**
     * Infrastructure-error scenario. A runner failure that is not a busy
     * rejection must propagate verbatim, never be remapped to a 409, so a real
     * spawn fault is not disguised as a concurrency conflict.
     */
    const store = new RunStoreService(OPTIONS)
    const failure = new Error('spawn seam exploded')
    const runner = { run: (): Promise<never> => Promise.reject(failure) }
    const service = new BootLabService(runner as unknown as ProbeRunnerService, store)

    await expect(service.run('valid')).rejects.toBe(failure)
  })

  it('runs a scenario, records it, and returns a success view', async () => {
    /**
     * Success scenario. A clean run must be recorded and returned with a success
     * outcome so the dashboard can immediately show and re-poll it.
     */
    const { service, store } = buildService(presetSpawner(spawnResult()))

    const view = await service.run('valid')

    expect(view.outcome).toBe('success')
    expect(store.list()).toHaveLength(1)
  })

  it('returns a validation-failure view with matched proofs', async () => {
    /**
     * Validation scenario. A run whose output carries the report and hook line
     * must be classified a validation failure with the expected-codes proof set.
     */
    const stdout = '{"issueCount":1,"codes":["BYMAX_CONFIG_MISSING"]}'
    const stderr =
      'environment validation failed (1 issue)\n\n  AUTH_JWT_SECRET  missing required value\n\nFix the variables above and restart the process.'
    const { service } = buildService(presetSpawner(spawnResult({ exitCode: 1, stdout, stderr })))

    const view = await service.run('missing-required')

    expect(view.outcome).toBe('validation-failure')
    expect(view.proofs.expectedCodesMatched).toBe(true)
  })

  it('maps an unknown scenario id to a 404', async () => {
    /**
     * Unknown-scenario scenario. A well-formed id that is not registered must
     * raise a NotFoundException, never start a probe.
     */
    const { service } = buildService(presetSpawner(spawnResult()))

    const run = service.run('does-not-exist')
    await expect(run).rejects.toBeInstanceOf(NotFoundException)
    await expect(run).rejects.toThrow('unknown scenario: does-not-exist')
  })

  it('maps a busy runner to a 409', async () => {
    /**
     * Single-flight scenario. A run requested while another is active must raise
     * a ConflictException, the 409 the controller surfaces.
     */
    let release: ((result: ProbeSpawnResult) => void) | undefined
    const pending = new Promise<ProbeSpawnResult>((resolve) => (release = resolve))
    const spawner: ProbeSpawner = {
      spawn: (input: ProbeSpawnInput): Promise<ProbeSpawnResult> => {
        void input
        return pending
      },
    }
    const { service } = buildService(spawner)

    const first = service.run('valid')
    await expect(service.run('valid')).rejects.toBeInstanceOf(ConflictException)
    release?.(spawnResult())
    await first
  })

  it('fetches a recorded run and 404s an unknown run id', async () => {
    /**
     * Lookup scenario. getRun must return the recorded view for a known id and
     * raise a NotFoundException for an unknown one.
     */
    const { service } = buildService(presetSpawner(spawnResult()))
    const recorded = await service.run('valid')

    expect(service.getRun(recorded.id).outcome).toBe('success')
    expect(() => service.getRun('unknown-id')).toThrow(NotFoundException)
    expect(() => service.getRun('unknown-id')).toThrow('unknown run: unknown-id')
  })
})
