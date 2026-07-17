/**
 * @fileoverview The query DTO for the typed access reads. `GET /access/get` and
 * `GET /access/has` both resolve a single `path` query string, which can arrive
 * missing, empty, or whitespace-only at runtime. This schema rejects those with
 * the shared structured 400 before the service runs, so a well-formed request
 * for an unknown path stays a not-found while an absent `path` is a bad request.
 * The value is trimmed so incidental surrounding whitespace never reaches the
 * schema-derived whitelist lookup.
 * @layer Utility
 */

import { z } from 'zod'

/** Schema for the `path` query of the access reads: a non-empty trimmed string. */
export const pathQuerySchema = z.string().trim().min(1)

/** The parsed, non-empty `path` query value. */
export type PathQuery = z.infer<typeof pathQuerySchema>
