/**
 * Unit tests for the secrets overlay.
 *
 * Layer: unit.
 * Goal: prove the overlay returns a composable, obviously-fake secret record
 * that satisfies the schema's secret-strength constraint.
 * Mocks: none.
 */

import { describe, expect, it } from '@jest/globals'

import { secretsOverlay } from './secrets-overlay.js'

describe('secretsOverlay', () => {
  it('materializes AUTH_JWT_SECRET as a screaming-snake key', () => {
    /**
     * Composition scenario. The overlay keys must be environment-variable names
     * so the record spreads directly over `process.env`; the JWT secret is the
     * canonical materialized value.
     */
    expect(secretsOverlay()).toHaveProperty('AUTH_JWT_SECRET')
  })

  it('provides a fake secret long enough to pass the min-length constraint', () => {
    /**
     * Boundary scenario. `auth.jwtSecret` requires at least 32 characters, so
     * the placeholder must clear that bar to let the app boot, while remaining
     * an obvious non-production value.
     */
    const secret = secretsOverlay().AUTH_JWT_SECRET ?? ''

    expect(secret.length).toBeGreaterThanOrEqual(32)
    expect(secret).toContain('fake')
  })
})
