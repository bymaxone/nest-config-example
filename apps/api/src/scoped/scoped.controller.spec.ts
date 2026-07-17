/**
 * Unit tests for the scoped controller.
 *
 * Layer: unit.
 * Goal: prove the route delegates to the service and returns its result
 * unchanged.
 * Mocks: the {@link ScopedInfoService} is replaced with a stub in the testing
 * module.
 */

import 'reflect-metadata'

import { describe, expect, it, jest } from '@jest/globals'
import { Test } from '@nestjs/testing'

import type { ScopedInfoView } from './scoped-info.service.js'
import { ScopedInfoService } from './scoped-info.service.js'
import { ScopedController } from './scoped.controller.js'

const info: ScopedInfoView = { label: 'scoped-demo', ttlSeconds: 60 }

/** Build the controller with a stub service exposing a fixed return value. */
async function buildController(): Promise<ScopedController> {
  const service = { getInfo: jest.fn().mockReturnValue(info) }
  const moduleRef = await Test.createTestingModule({
    controllers: [ScopedController],
    providers: [{ provide: ScopedInfoService, useValue: service }],
  }).compile()

  return moduleRef.get(ScopedController)
}

describe('ScopedController', () => {
  it('returns the scoped info from the service', async () => {
    /**
     * Info-route scenario. `GET /scoped/info` must forward the service result
     * unchanged.
     */
    const controller = await buildController()

    expect(controller.getInfo()).toBe(info)
  })
})
