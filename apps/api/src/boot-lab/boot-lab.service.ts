/**
 * @fileoverview The Boot Lab orchestrator. It exposes the public scenario list,
 * runs a scenario by id through the runner, records the result, and projects
 * every response through the pure view mappers. It owns the HTTP error mapping
 * for the two control conditions the runner surfaces: an unknown scenario id is a
 * 404, and a busy runner is a 409, so a concurrency rejection is never confused
 * with a validation or infrastructure outcome.
 * @layer Service
 */

import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common'

import { getScenario, SCENARIOS } from '../../probes/scenarios.js'
import type { ProbeScenario } from '../../probes/scenarios.js'
import { BootLabBusyError } from './boot-lab.errors.js'
import type { BootLabRunView, ScenarioView } from './boot-lab.views.js'
import { toRunView, toScenarioView } from './boot-lab.views.js'
import { ProbeRunnerService } from './probe-runner.service.js'
import { RunStoreService } from './run-store.service.js'

/**
 * Serves the Boot Lab scenario list and orchestrates probe runs.
 */
@Injectable()
export class BootLabService {
  public constructor(
    @Inject(ProbeRunnerService) private readonly runner: ProbeRunnerService,
    @Inject(RunStoreService) private readonly store: RunStoreService,
  ) {}

  /**
   * List every scenario as public, value-free metadata.
   *
   * @returns The scenario views in registry order.
   */
  public listScenarios(): ScenarioView[] {
    return SCENARIOS.map(toScenarioView)
  }

  /**
   * Run a scenario by id and return the recorded run view.
   *
   * @param scenarioId - The scenario id from the validated request body.
   * @returns The stored run projected to its response view.
   * @throws NotFoundException when the scenario id is not registered.
   * @throws ConflictException when a probe run is already in progress.
   */
  public async run(scenarioId: string): Promise<BootLabRunView> {
    const scenario = this.requireScenario(scenarioId)
    const result = await this.launch(scenario)
    const run = this.store.record(scenarioId, result)
    return toRunView(run, scenario)
  }

  /**
   * Fetch a recorded run by its id.
   *
   * @param id - The run id.
   * @returns The stored run projected to its response view.
   * @throws NotFoundException when the run id is unknown or evicted.
   */
  public getRun(id: string): BootLabRunView {
    const run = this.store.getById(id)
    if (run === undefined) throw new NotFoundException(`unknown run: ${id}`)
    return toRunView(run, this.requireScenario(run.scenarioId))
  }

  /** Resolve a scenario or raise a 404 for an unregistered id. */
  private requireScenario(scenarioId: string): ProbeScenario {
    const scenario = getScenario(scenarioId)
    if (scenario === undefined) throw new NotFoundException(`unknown scenario: ${scenarioId}`)
    return scenario
  }

  /** Launch the runner, translating a busy rejection into a 409. */
  private async launch(scenario: ProbeScenario): ReturnType<ProbeRunnerService['run']> {
    try {
      return await this.runner.run(scenario)
    } catch (error) {
      if (error instanceof BootLabBusyError) throw new ConflictException(error.message)
      throw error
    }
  }
}
