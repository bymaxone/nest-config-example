/**
 * @fileoverview The request DTO for triggering a Boot Lab run. It accepts only a
 * scenario id string; the controller resolves that id against the static
 * registry and returns 404 for an unregistered one, so a well-formed request for
 * an unknown scenario is a not-found, not a malformed body. No schema, source, or
 * code is ever accepted from the client: the closed surface is enforced here.
 * @layer Utility
 */

import { z } from 'zod'

/** Schema for `POST /boot-lab/run`: a single non-empty scenario id. */
export const runRequestSchema = z.object({
  scenarioId: z.string().min(1),
})

/** The parsed request body for a Boot Lab run. */
export type RunRequestDto = z.infer<typeof runRequestSchema>
