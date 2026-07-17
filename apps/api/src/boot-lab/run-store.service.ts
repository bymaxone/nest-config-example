/**
 * @fileoverview The Boot Lab run store: a bounded in-memory ring buffer of the
 * most recent probe runs. It holds no datastore and no persistence; it exists so
 * the dashboard can poll a recent run by id after triggering it. The oldest run
 * is evicted once the configured limit is exceeded, keeping memory flat no matter
 * how many probes are launched over the life of the process.
 * @layer Service
 */

import { randomUUID } from 'node:crypto'

import { Inject, Injectable } from '@nestjs/common'

import type { BootLabOptions } from './boot-lab.tokens.js'
import { BOOT_LAB_OPTIONS } from './boot-lab.tokens.js'
import type { ProbeRunResult } from './probe-runner.service.js'

/** One stored run: an id, the scenario it ran, when it started, and its result. */
export interface ProbeRun {
  /** Unique identifier assigned when the run is recorded. */
  readonly id: string
  /** The scenario id the run exercised. */
  readonly scenarioId: string
  /** ISO-8601 timestamp of when the run was recorded. */
  readonly startedAt: string
  /** The classified run result captured by the runner. */
  readonly result: ProbeRunResult
}

/**
 * Retains the most recent probe runs in a bounded ring buffer.
 */
@Injectable()
export class RunStoreService {
  /** Runs in insertion order; the oldest is evicted past the history limit. */
  private readonly runs: ProbeRun[] = []

  public constructor(@Inject(BOOT_LAB_OPTIONS) private readonly options: BootLabOptions) {}

  /**
   * Record a run and evict the oldest entries beyond the history limit.
   *
   * @param scenarioId - The scenario the run exercised.
   * @param result - The classified result captured by the runner.
   * @returns The stored run, including its assigned id and timestamp.
   */
  public record(scenarioId: string, result: ProbeRunResult): ProbeRun {
    const run: ProbeRun = {
      id: randomUUID(),
      scenarioId,
      startedAt: new Date().toISOString(),
      result,
    }
    this.runs.push(run)
    while (this.runs.length > this.options.historyLimit) {
      this.runs.shift()
    }
    return run
  }

  /**
   * Resolve a stored run by its id.
   *
   * @param id - The run id to look up.
   * @returns The matching run, or `undefined` when it is unknown or evicted.
   */
  public getById(id: string): ProbeRun | undefined {
    return this.runs.find((run) => run.id === id)
  }

  /**
   * List the retained runs, most recent first.
   *
   * @returns A defensive copy of the retained runs in newest-first order.
   */
  public list(): readonly ProbeRun[] {
    return [...this.runs].reverse()
  }
}
