/**
 * Unit tests for the access controller.
 *
 * Layer: unit.
 * Goal: prove each route delegates to the service and returns its result
 * unchanged, so routing and query-parameter wiring are correct independent of
 * the service's own logic.
 * Mocks: the {@link AccessService} is replaced with a stub in the testing module.
 */

import 'reflect-metadata'

import { describe, expect, it, jest } from '@jest/globals'
import { Test } from '@nestjs/testing'

import type { AccessValueResult, AnnotatedTree, MutationProbeResult } from './access.service.js'
import { AccessController } from './access.controller.js'
import { AccessService } from './access.service.js'

const valueResult: AccessValueResult = { path: 'server.port', value: 3001, runtimeType: 'number' }
const tree: AnnotatedTree = { server: { port: { value: 3001, runtimeType: 'number' } } }
const mutationResult: MutationProbeResult = {
  threw: true,
  errorName: 'TypeError',
  message: 'Cannot assign to read only property',
  valueUnchanged: true,
}

/** Build the controller with a stub service exposing fixed return values. */
async function buildController(): Promise<AccessController> {
  const service = {
    getValue: jest.fn().mockReturnValue(valueResult),
    hasValue: jest.fn().mockReturnValue(true),
    getAllAnnotated: jest.fn().mockReturnValue(tree),
    attemptMutation: jest.fn().mockReturnValue(mutationResult),
  }
  const moduleRef = await Test.createTestingModule({
    controllers: [AccessController],
    providers: [{ provide: AccessService, useValue: service }],
  }).compile()

  return moduleRef.get(AccessController)
}

describe('AccessController', () => {
  it('returns the value result from the service for the requested path', async () => {
    /**
     * Get-route scenario. `GET /access/get?path=` must forward the query
     * parameter to the service and return its result unchanged.
     */
    const controller = await buildController()

    expect(controller.getValue('server.port')).toBe(valueResult)
  })

  it('wraps the service presence result with the requested path', async () => {
    /**
     * Has-route scenario. `GET /access/has?path=` must echo the requested path
     * alongside the service's boolean presence result.
     */
    const controller = await buildController()

    expect(controller.hasValue('mail.replyTo')).toEqual({ path: 'mail.replyTo', present: true })
  })

  it('returns the annotated tree from the service', async () => {
    /**
     * Tree-route scenario. `GET /access/all` must forward the service result
     * unchanged.
     */
    const controller = await buildController()

    expect(controller.getAll()).toBe(tree)
  })

  it('returns the mutation probe result from the service', async () => {
    /**
     * Mutate-route scenario. `POST /access/mutate` must forward the service
     * result unchanged.
     */
    const controller = await buildController()

    expect(controller.mutate()).toBe(mutationResult)
  })
})
