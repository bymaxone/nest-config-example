/**
 * @fileoverview The Boot Lab HTTP surface. Three routes list the scenarios,
 * trigger a run by id, and fetch a recorded run. The whole controller is behind
 * the feature-flag guard, so the surface disables entirely when `features.bootLab`
 * is off. The run route accepts a scenario id only, validated by the shared Zod
 * pipe; no schema, environment content, or code is ever accepted from the client.
 * Documentation is JSDoc, not Swagger, matching the family convention.
 * @layer Controller
 */

import { Body, Controller, Get, HttpCode, Inject, Param, Post, UseGuards } from '@nestjs/common'

import { BootLabEnabledGuard } from './boot-lab.enabled.guard.js'
import { BootLabService } from './boot-lab.service.js'
import type { BootLabRunView, ScenarioView } from './boot-lab.views.js'
import { runRequestSchema } from './dto/run-request.dto.js'
import type { RunRequestDto } from './dto/run-request.dto.js'
import { ZodValidationPipe } from '../common/zod-validation.pipe.js'

/**
 * Serves the Boot Lab scenario list, run trigger, and run lookup.
 */
@Controller('boot-lab')
@UseGuards(BootLabEnabledGuard)
export class BootLabController {
  public constructor(@Inject(BootLabService) private readonly service: BootLabService) {}

  /**
   * List the curated scenarios as public, value-free metadata.
   *
   * @returns The scenario views in registry order.
   */
  @Get('scenarios')
  public getScenarios(): ScenarioView[] {
    return this.service.listScenarios()
  }

  /**
   * Trigger a probe run for a statically defined scenario id.
   *
   * @param body - The validated request body carrying the scenario id.
   * @returns The recorded run with its extracted report, codes, and proofs.
   */
  @Post('run')
  @HttpCode(200)
  public run(
    @Body(new ZodValidationPipe(runRequestSchema)) body: RunRequestDto,
  ): Promise<BootLabRunView> {
    return this.service.run(body.scenarioId)
  }

  /**
   * Fetch a recorded run by its id.
   *
   * @param id - The run id to look up.
   * @returns The stored run projected to its response view.
   */
  @Get('runs/:id')
  public getRun(@Param('id') id: string): BootLabRunView {
    return this.service.getRun(id)
  }
}
