/**
 * Unit tests for the testing cookbook service.
 *
 * Layer: unit.
 * Goal: prove the three curated recipes load their real source files (not a
 * hand-copied snippet) and carry stable metadata the cookbook page renders.
 * Mocks: none; the service reads this package's actual spec files from disk.
 */

import { describe, expect, it } from '@jest/globals'

import type { CookbookRecipe } from './testing-cookbook.service.js'
import { TestingCookbookService } from './testing-cookbook.service.js'

const recipes: readonly CookbookRecipe[] = new TestingCookbookService().getRecipes()

/** Find the single recipe for an id, or fail loudly. */
function recipe(id: string): CookbookRecipe {
  const found = recipes.find((candidate) => candidate.id === id)
  if (found === undefined) throw new Error(`no recipe for ${id}`)
  return found
}

describe('TestingCookbookService', () => {
  it('returns exactly the three spec §12.5 recipes', () => {
    /**
     * Inventory scenario. The curated set must be the createTestConfig,
     * configTestingModule, and module-compilation-harness recipes, in order.
     */
    expect(recipes.map((entry) => entry.id)).toEqual([
      'create-test-config',
      'config-testing-module',
      'module-compilation-harness',
    ])
  })

  it('loads the real createTestConfig recipe source', () => {
    /**
     * Real-source scenario. The recipe must carry the actual spec file's text,
     * not a duplicated snippet, so its code contains the real helper call.
     */
    const entry = recipe('create-test-config')
    expect(entry.filePath).toBe('apps/api/src/access/access.service.spec.ts')
    expect(entry.code).toContain('createTestConfig(envSchema')
  })

  it('loads the real configTestingModule recipe source', () => {
    /**
     * Real-source scenario. The recipe must render the real subpath-resolution
     * spec, proving the published `./testing` entry point.
     */
    const entry = recipe('config-testing-module')
    expect(entry.filePath).toBe('apps/api/test/testing-subpath-probe.spec.ts')
    expect(entry.code).toContain('configTestingModule')
  })

  it('loads the real module-compilation-harness recipe source', () => {
    /**
     * Real-source scenario. The recipe must render the real e2e harness that
     * asserts the structured BymaxConfigValidationError.
     */
    const entry = recipe('module-compilation-harness')
    expect(entry.filePath).toBe('apps/api/test/validation-error.e2e-spec.ts')
    expect(entry.code).toContain('BymaxConfigValidationError')
  })

  it('never trails whitespace on a loaded recipe body', () => {
    /**
     * Formatting scenario. Every recipe's code must be trimmed of trailing
     * newlines/whitespace so the rendered code block has no dangling blank lines.
     */
    for (const entry of recipes) {
      expect(entry.code).toBe(entry.code.trimEnd())
    }
  })
})
