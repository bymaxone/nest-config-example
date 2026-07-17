/**
 * Unit tests for the testing cookbook controller.
 *
 * Layer: unit.
 * Goal: prove the route delegates to the service and returns its recipes
 * unchanged.
 * Mocks: the {@link TestingCookbookService} is replaced with a stub in the
 * testing module.
 */

import 'reflect-metadata'

import { describe, expect, it, jest } from '@jest/globals'
import { Test } from '@nestjs/testing'

import type { CookbookRecipe } from './testing-cookbook.service.js'
import { TestingCookbookController } from './testing-cookbook.controller.js'
import { TestingCookbookService } from './testing-cookbook.service.js'

const stubRecipes: readonly CookbookRecipe[] = [
  {
    id: 'create-test-config',
    title: 'Build a service test with createTestConfig overrides',
    description: 'stub',
    filePath: 'apps/api/src/access/access.service.spec.ts',
    code: 'stub code',
  },
]

describe('TestingCookbookController', () => {
  it('returns the recipes produced by the service', async () => {
    /**
     * Cookbook-route scenario. `GET /cookbook/recipes` must forward exactly
     * the service recipes, so the controller performs no derivation of its own.
     */
    const service = { getRecipes: jest.fn().mockReturnValue(stubRecipes) }
    const moduleRef = await Test.createTestingModule({
      controllers: [TestingCookbookController],
      providers: [{ provide: TestingCookbookService, useValue: service }],
    }).compile()

    expect(moduleRef.get(TestingCookbookController).getRecipes()).toBe(stubRecipes)
  })
})
