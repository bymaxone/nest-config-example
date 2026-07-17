/**
 * Unit tests for the app-policy config masking utility.
 *
 * Layer: unit.
 * Goal: prove secret leaves are masked by full dot-path, non-secret leaves are
 * preserved, and the frozen input is never mutated.
 * Mocks: none.
 */

import { describe, expect, it } from '@jest/globals'

import { MASK, maskConfigTree, SECRET_PATHS } from './mask.js'

describe('maskConfigTree', () => {
  it('masks a secret leaf identified by its full dot-path', () => {
    /**
     * Masking scenario. The classified path `auth.jwtSecret` must be replaced
     * with the mask while its sibling stays visible, proving matching is by full
     * path, not by leaf name alone.
     */
    const tree = maskConfigTree(
      { auth: { jwtSecret: 'super-secret-value', accessTtlSeconds: 900 } },
      ['auth.jwtSecret'],
    )

    expect(tree.auth).toEqual({ jwtSecret: MASK, accessTtlSeconds: 900 })
  })

  it('leaves the tree untouched when no path is classified secret', () => {
    /**
     * Pass-through scenario. With no secret paths, the output must equal the
     * input structurally, so masking never hides more than it is told to.
     */
    const input = { server: { port: 3001 }, redis: { url: 'redis://localhost' } }

    expect(maskConfigTree(input, [])).toEqual(input)
  })

  it('does not mutate the deep-frozen input', () => {
    /**
     * Immutability scenario. Passing the frozen config straight from `getAll()`
     * must be safe: the utility builds a new graph, so the original keeps its
     * real value and no frozen-assignment error is thrown.
     */
    const inner = Object.freeze({ jwtSecret: 'raw-secret', accessTtlSeconds: 900 })
    const input = Object.freeze({ auth: inner })

    const masked = maskConfigTree(input, ['auth.jwtSecret'])

    expect(masked.auth).toEqual({ jwtSecret: MASK, accessTtlSeconds: 900 })
    expect(inner.jwtSecret).toBe('raw-secret')
  })

  it('returns an empty record when the top-level input is not a plain object', () => {
    /**
     * Non-record-root scenario. The masker guarantees a `Record` result, so a
     * non-plain-object root such as an array collapses to an empty record
     * rather than leaking a non-record shape to the tree endpoint.
     */
    expect(maskConfigTree([], ['auth.jwtSecret'])).toEqual({})
  })

  it('classifies auth.jwtSecret as a secret by default', () => {
    /**
     * Policy scenario. The exported secret list is the app's classification, so
     * the JWT secret must be present to guarantee the tree endpoint masks it.
     */
    expect(SECRET_PATHS).toContain('auth.jwtSecret')
  })

  it('renders secrets as the fixed eight-asterisk placeholder', () => {
    /**
     * Placeholder scenario. The mask is a fixed, recognizable token, so the
     * exact placeholder is pinned rather than compared only against itself.
     */
    expect(MASK).toBe('********')
  })
})
