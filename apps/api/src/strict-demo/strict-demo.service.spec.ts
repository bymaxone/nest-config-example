/**
 * Unit tests for the strict-demo service.
 *
 * Layer: unit.
 * Goal: prove the view reports the app's real strict registration flag
 * alongside the fixed Boot Lab scenario ids the Strict page links to.
 * Mocks: none; the service reads a module-level constant, no injected
 * dependency.
 */

import { describe, expect, it } from '@jest/globals'

import { StrictDemoService } from './strict-demo.service.js'

describe('StrictDemoService', () => {
  it('reports the app strict flag and the strict/contrast scenario ids', () => {
    /**
     * Metadata scenario. The view must carry `appStrict: false` (this app's
     * real registration), the `strict-unknown` and `valid` scenario ids, and a
     * non-empty explanation.
     */
    const view = new StrictDemoService().getScenarios()

    expect(view).toMatchObject({
      appStrict: false,
      strictScenarioId: 'strict-unknown',
      contrastScenarioId: 'valid',
    })
    expect(view.explanation.length).toBeGreaterThan(0)
  })
})
