/**
 * Unit tests for the access path-query DTO.
 *
 * Layer: unit.
 * Goal: prove the bounded dotted-identifier schema still accepts every real
 * schema-derived `namespace.leaf` path (so the guard never rejects a valid
 * read), while rejecting oversized and malformed input at the DTO layer instead
 * of letting it reach the whitelist lookup.
 * Mocks: none; the real {@link MappingService} derives the canonical path set
 * from the production schema.
 */

import { describe, expect, it } from '@jest/globals'

import { MappingService } from '../../mapping/mapping.service.js'
import { pathQuerySchema } from './path-query.dto.js'

/** Every real, whitelisted dot-path, derived from the production schema. */
const realPaths = new MappingService().getRows().map((row) => row.path)

describe('pathQuerySchema', () => {
  it.each(realPaths)('accepts the real whitelisted path %s', (path) => {
    /**
     * Positive scenario. Each schema-derived path — including camelCase leaves
     * such as `auth.jwtSecret` and the deeper `nested.diagnostics` group — must
     * still parse, so bounding the input never rejects a legitimate read.
     */
    expect(pathQuerySchema.safeParse(path).success).toBe(true)
  })

  it('rejects an oversized path', () => {
    /**
     * Oversized scenario. Input far longer than any real dot-path fails the
     * length cap and is rejected here, never reaching the whitelist lookup or
     * being reflected in a not-found message.
     */
    const oversized = `server.${'x'.repeat(200)}`

    expect(pathQuerySchema.safeParse(oversized).success).toBe(false)
  })

  it('rejects a single-segment path with no dot', () => {
    /**
     * Malformed scenario. A bare identifier lacks the two-level dotted shape of
     * a real path, so it is a bad request rather than a not-found.
     */
    expect(pathQuerySchema.safeParse('server').success).toBe(false)
  })

  it('rejects a path with non-identifier characters', () => {
    /**
     * Injection-shaped scenario. Characters outside the identifier set never
     * appear in a real path and are rejected before any lookup runs.
     */
    expect(pathQuerySchema.safeParse('server.port; drop').success).toBe(false)
    expect(pathQuerySchema.safeParse('server..port').success).toBe(false)
  })

  it('rejects a path deeper than two segments', () => {
    /**
     * Too-deep scenario. The mapping is derived over exactly two levels and the
     * resolver reads exactly two, so a three-segment value can never map to a
     * known leaf; it is a bad request here rather than a not-found later.
     */
    expect(pathQuerySchema.safeParse('nested.diagnostics.slowMillis').success).toBe(false)
    expect(pathQuerySchema.safeParse('a.b.c').success).toBe(false)
  })

  it('rejects a blank path', () => {
    /**
     * Blank scenario. An empty or whitespace-only value is trimmed away and
     * rejected, preserving the missing/blank bad-request behavior.
     */
    expect(pathQuerySchema.safeParse('   ').success).toBe(false)
  })
})
