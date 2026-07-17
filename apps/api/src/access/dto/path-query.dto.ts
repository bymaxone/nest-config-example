/**
 * @fileoverview The query DTO for the typed access reads. `GET /access/get` and
 * `GET /access/has` both resolve a single `path` query string, which can arrive
 * missing, empty, whitespace-only, oversized, or malformed at runtime. This
 * schema bounds the input to the shape of a real configuration dot-path — a
 * length-capped run of dotted identifier segments, at least two deep — so
 * arbitrary or oversized input is rejected with the shared structured 400 at the
 * DTO layer instead of reaching the whitelist lookup and being reflected in the
 * not-found message. A well-formed but unknown path stays a not-found, while a
 * missing, blank, oversized, or non-dotted value is a bad request. The value is
 * trimmed so incidental surrounding whitespace never reaches the lookup.
 * @layer Utility
 */

import { z } from 'zod'

/** The largest accepted `path` length, comfortably above every real dot-path. */
const MAX_PATH_LENGTH = 128

/**
 * The accepted `path` shape: two or more dot-separated identifier segments.
 *
 * Each segment starts with a letter or underscore and continues with letters,
 * digits, or underscores, matching every schema-derived `namespace.leaf` path
 * (including camelCase leaves like `jwtSecret` or `poolMax`). Requiring at least
 * two segments keeps the DTO aligned with the two-level dot-path convention
 * without over-constraining: a well-formed but unmapped path still resolves to a
 * not-found, only malformed input is rejected here.
 */
const DOTTED_PATH = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)+$/

/**
 * Schema for the `path` query of the access reads: a trimmed, length-capped
 * dotted-identifier string of at least two segments.
 */
export const pathQuerySchema = z.string().trim().min(1).max(MAX_PATH_LENGTH).regex(DOTTED_PATH)

/** The parsed, well-formed `path` query value. */
export type PathQuery = z.infer<typeof pathQuerySchema>
