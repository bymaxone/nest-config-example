/**
 * Unit tests for the config-tree controller.
 *
 * Layer: unit.
 * Goal: prove each route delegates to the service and returns its result
 * unchanged, so routing and wiring are correct independent of the service.
 * Mocks: the {@link ConfigTreeService} is replaced with a stub in the testing
 * module.
 */

import 'reflect-metadata'

import { describe, expect, it, jest } from '@jest/globals'
import { Test } from '@nestjs/testing'

import type { ConfigMeta } from './config-tree.service.js'
import { ConfigTreeController } from './config-tree.controller.js'
import { ConfigTreeService } from './config-tree.service.js'

const maskedTree = { auth: { jwtSecret: '********' } }
const meta: ConfigMeta = {
  namespaces: ['server', 'auth'],
  leafCount: 12,
  strict: false,
  validationDurationMs: 3,
}

/** Build the controller with a stub service exposing fixed return values. */
async function buildController(): Promise<ConfigTreeController> {
  const service = {
    getMaskedTree: jest.fn().mockReturnValue(maskedTree),
    getMeta: jest.fn().mockReturnValue(meta),
  }
  const moduleRef = await Test.createTestingModule({
    controllers: [ConfigTreeController],
    providers: [{ provide: ConfigTreeService, useValue: service }],
  }).compile()

  return moduleRef.get(ConfigTreeController)
}

describe('ConfigTreeController', () => {
  it('returns the masked tree from the service', async () => {
    /**
     * Tree-route scenario. `GET /config/tree` must hand back exactly what the
     * service produced, so the controller adds no transformation of its own.
     */
    const controller = await buildController()

    expect(controller.getTree()).toBe(maskedTree)
  })

  it('returns the metadata summary from the service', async () => {
    /**
     * Meta-route scenario. `GET /config/meta` must forward the service summary
     * unchanged, keeping the metadata contract owned by the service.
     */
    const controller = await buildController()

    expect(controller.getMeta()).toBe(meta)
  })
})
