/**
 * Unit tests for the downstream controller.
 *
 * Layer: unit.
 * Goal: prove the route delegates to the service and returns its result
 * unchanged.
 * Mocks: the {@link DownstreamService} is replaced with a stub in the testing
 * module.
 */

import 'reflect-metadata'

import { describe, expect, it, jest } from '@jest/globals'
import { Test } from '@nestjs/testing'

import type { DownstreamOptionsView } from './downstream.service.js'
import { DownstreamController } from './downstream.controller.js'
import { DownstreamService } from './downstream.service.js'

const view: DownstreamOptionsView = {
  fakeLib: { url: 'redis://cache:6379', namespace: 'nest-config-example', ttlSeconds: 900 },
  rawConfigToken: { namespaceCount: 8, sameReferenceAsConfigService: true },
}

/** Build the controller with a stub service exposing a fixed return value. */
async function buildController(): Promise<DownstreamController> {
  const service = { getOptionsView: jest.fn().mockReturnValue(view) }
  const moduleRef = await Test.createTestingModule({
    controllers: [DownstreamController],
    providers: [{ provide: DownstreamService, useValue: service }],
  }).compile()

  return moduleRef.get(DownstreamController)
}

describe('DownstreamController', () => {
  it('returns the combined view from the service', async () => {
    /**
     * Options-route scenario. `GET /downstream/options` must forward the
     * service result unchanged.
     */
    const controller = await buildController()

    expect(controller.getOptions()).toBe(view)
  })
})
