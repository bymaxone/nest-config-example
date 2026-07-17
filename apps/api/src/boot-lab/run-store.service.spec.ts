/**
 * Unit tests for RunStoreService.
 *
 * Layer: unit.
 * Goal: prove the ring buffer records runs, resolves them by id, lists them
 * newest-first, and evicts the oldest once the history limit is exceeded.
 * Mocks: none; the store is instantiated directly with fixed options.
 */

import { describe, expect, it } from '@jest/globals'

import type { BootLabOptions } from './boot-lab.tokens.js'
import type { ProbeRunResult } from './probe-runner.service.js'
import { RunStoreService } from './run-store.service.js'

/** Build store options with a small history limit for eviction tests. */
function buildOptions(historyLimit: number): BootLabOptions {
  return { nodeExecPath: 'node', probeScriptPath: '/probe.js', timeoutMs: 1000, historyLimit }
}

/** Build a minimal success result; fields are irrelevant to the store itself. */
function buildResult(): ProbeRunResult {
  return {
    outcome: 'success',
    exitCode: 0,
    signal: null,
    durationMs: 1,
    timedOut: false,
    stdout: '',
    stderr: '',
  }
}

describe('RunStoreService', () => {
  it('records a run with an id, scenario id, timestamp, and result', () => {
    /**
     * Recording scenario. A recorded run must carry a non-empty id, the scenario
     * it ran, an ISO timestamp, and the exact result, so the dashboard can poll
     * it back after triggering.
     */
    const store = new RunStoreService(buildOptions(50))

    const run = store.record('valid', buildResult())

    expect(run.id).not.toHaveLength(0)
    expect(run.scenarioId).toBe('valid')
    expect(Number.isNaN(Date.parse(run.startedAt))).toBe(false)
    expect(run.result.outcome).toBe('success')
  })

  it('resolves a recorded run by id and returns undefined for an unknown id', () => {
    /**
     * Lookup scenario. getById must return the stored run for a known id and
     * undefined otherwise, so an unknown or evicted id becomes a 404 upstream.
     */
    const store = new RunStoreService(buildOptions(50))
    const run = store.record('valid', buildResult())

    expect(store.getById(run.id)).toBe(run)
    expect(store.getById('unknown-id')).toBeUndefined()
  })

  it('lists retained runs newest first', () => {
    /**
     * Ordering scenario. The list must present the most recent run first so the
     * dashboard shows the latest activity at the top.
     */
    const store = new RunStoreService(buildOptions(50))
    const first = store.record('valid', buildResult())
    const second = store.record('missing-required', buildResult())

    expect(store.list().map((run) => run.id)).toEqual([second.id, first.id])
  })

  it('evicts the oldest run once the history limit is exceeded', () => {
    /**
     * Eviction scenario. With a limit of two, recording a third run must drop
     * the oldest, keeping memory flat regardless of how many probes are run.
     */
    const store = new RunStoreService(buildOptions(2))
    const first = store.record('valid', buildResult())
    store.record('missing-required', buildResult())
    store.record('invalid-values', buildResult())

    expect(store.getById(first.id)).toBeUndefined()
    expect(store.list()).toHaveLength(2)
  })
})
