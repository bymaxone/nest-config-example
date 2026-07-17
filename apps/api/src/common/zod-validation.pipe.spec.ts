/**
 * Unit tests for ZodValidationPipe.
 *
 * Layer: unit.
 * Goal: prove the pipe returns parsed data on success and throws a structured
 * value-free 400 on failure.
 * Mocks: none; a small inline schema drives both paths.
 */

import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from '@jest/globals'
import { z } from 'zod'

import { ZodValidationPipe } from './zod-validation.pipe.js'

/** A minimal schema exercising the pipe's success and failure paths. */
const schema = z.object({ scenarioId: z.string().min(1) })

describe('ZodValidationPipe', () => {
  it('returns the parsed value when the payload is valid', () => {
    /**
     * Success scenario. A payload that matches the schema must pass through
     * typed and unchanged, the contract the controller relies on.
     */
    const pipe = new ZodValidationPipe(schema)

    expect(pipe.transform({ scenarioId: 'valid' })).toEqual({ scenarioId: 'valid' })
  })

  it('throws a structured 400 when the payload is invalid', () => {
    /**
     * Failure scenario. A malformed payload must raise a BadRequestException whose
     * body is a value-free { error: { code, issues } } shape.
     */
    const pipe = new ZodValidationPipe(schema)

    let caught: unknown
    try {
      pipe.transform({})
    } catch (error) {
      caught = error
    }

    if (!(caught instanceof BadRequestException)) {
      throw new Error('expected a BadRequestException')
    }
    const body = caught.getResponse() as {
      error: { code: string; issues: { path: string }[] }
    }
    expect(body.error.code).toBe('VALIDATION')
    expect(body.error.issues[0]?.path).toBe('scenarioId')
  })

  it('joins a nested issue path with dots', () => {
    /**
     * Nested-path scenario. A failure deeper than the top level must report its
     * path segments joined by dots, so a consumer can locate the offending
     * field; a single-segment path alone would not exercise the join separator.
     */
    const nested = z.object({ outer: z.object({ inner: z.string() }) })
    const pipe = new ZodValidationPipe(nested)

    let caught: unknown
    try {
      pipe.transform({ outer: {} })
    } catch (error) {
      caught = error
    }

    if (!(caught instanceof BadRequestException)) {
      throw new Error('expected a BadRequestException')
    }
    const body = caught.getResponse() as { error: { issues: { path: string }[] } }
    expect(body.error.issues[0]?.path).toBe('outer.inner')
  })
})
