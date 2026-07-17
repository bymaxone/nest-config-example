/**
 * @fileoverview The shared request-validation pipe. It parses an incoming
 * request payload against a Zod schema and, on failure, throws a
 * `BadRequestException` whose body is a structured, value-free
 * `{ error: { code, issues } }` shape. This is the single DTO-validation path
 * for the API: controllers attach it to a route parameter with the schema for
 * that route, so no controller reimplements parsing or error shaping.
 * @layer Utility
 */

import { BadRequestException, Injectable } from '@nestjs/common'
import type { PipeTransform } from '@nestjs/common'
import type { ZodError, ZodType } from 'zod'

/** One structured, value-free validation issue returned to the client. */
interface ValidationIssue {
  /** The dot-joined path to the offending field. */
  readonly path: string
  /** The Zod issue code classifying the failure. */
  readonly code: string
  /** The human-readable, value-free failure description. */
  readonly message: string
}

/** Map a Zod error to the value-free issue list surfaced in the response. */
function toIssues(error: ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    code: issue.code,
    message: issue.message,
  }))
}

/**
 * Validates a request payload against a Zod schema, or rejects with a 400.
 *
 * @typeParam TOutput - The parsed output type the schema produces.
 */
@Injectable()
export class ZodValidationPipe<TOutput> implements PipeTransform<unknown, TOutput> {
  public constructor(private readonly schema: ZodType<TOutput>) {}

  /**
   * Parse and return the payload, or throw a structured 400 on failure.
   *
   * @param value - The raw request payload to validate.
   * @returns The parsed, typed payload.
   * @throws BadRequestException with a `{ error: { code, issues } }` body.
   */
  public transform(value: unknown): TOutput {
    const result = this.schema.safeParse(value)
    if (!result.success) {
      throw new BadRequestException({
        error: { code: 'VALIDATION', issues: toIssues(result.error) },
      })
    }
    return result.data
  }
}
