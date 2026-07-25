/**
 * Unit tests for the mapping controller.
 *
 * Layer: unit.
 * Goal: prove the route delegates to the service and returns its rows unchanged.
 * Mocks: the {@link MappingService} is replaced with a stub in the testing
 * module.
 */

import 'reflect-metadata'

import { describe, expect, it, jest } from '@jest/globals'
import { Test } from '@nestjs/testing'

import type { MappingRow } from './mapping.service.js'
import { MappingController } from './mapping.controller.js'
import { MappingService } from './mapping.service.js'

const stubRows: readonly MappingRow[] = [
  {
    path: 'server.port',
    variable: 'SERVER_PORT',
    type: 'number',
    hasDefault: true,
    optional: false,
    overridden: false,
  },
]

describe('MappingController', () => {
  it('returns the rows produced by the service', async () => {
    /**
     * Mapping-route scenario. `GET /config/mapping` must forward exactly the
     * service rows, so the controller performs no derivation of its own.
     */
    const service = { getRows: jest.fn().mockReturnValue(stubRows) }
    const moduleRef = await Test.createTestingModule({
      controllers: [MappingController],
      providers: [{ provide: MappingService, useValue: service }],
    }).compile()

    expect(moduleRef.get(MappingController).getMapping()).toBe(stubRows)
  })
})
