/**
 * Unit tests for the strict-demo controller.
 *
 * Layer: unit.
 * Goal: prove the route delegates to the service and returns its result
 * unchanged.
 * Mocks: the {@link StrictDemoService} is replaced with a stub in the testing
 * module.
 */

import 'reflect-metadata'

import { describe, expect, it, jest } from '@jest/globals'
import { Test } from '@nestjs/testing'

import type { StrictScenariosView } from './strict-demo.service.js'
import { StrictDemoController } from './strict-demo.controller.js'
import { StrictDemoService } from './strict-demo.service.js'

const view: StrictScenariosView = {
  appStrict: false,
  strictScenarioId: 'strict-unknown',
  contrastScenarioId: 'valid',
  explanation: 'explanation text',
}

/** Build the controller with a stub service exposing a fixed return value. */
async function buildController(): Promise<StrictDemoController> {
  const service = { getScenarios: jest.fn().mockReturnValue(view) }
  const moduleRef = await Test.createTestingModule({
    controllers: [StrictDemoController],
    providers: [{ provide: StrictDemoService, useValue: service }],
  }).compile()

  return moduleRef.get(StrictDemoController)
}

describe('StrictDemoController', () => {
  it('returns the strict scenarios view from the service', async () => {
    /**
     * Scenarios-route scenario. `GET /strict/scenarios` must forward the
     * service result unchanged.
     */
    const controller = await buildController()

    expect(controller.getScenarios()).toBe(view)
  })
})
