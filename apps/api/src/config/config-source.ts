/**
 * @fileoverview The single place this service reads the process environment.
 * It composes the raw validation source by spreading the secrets overlay over
 * `process.env`, so the overlay wins on conflicts. Keeping this composition in
 * one file is what lets the rest of the application forbid any other
 * `process.env` access: everything downstream consumes the validated,
 * deep-frozen config through dependency injection instead.
 * @layer Config
 */

import { secretsOverlay } from './secrets-overlay.js'

/**
 * Build the raw, string-shaped source record the schema validates against.
 *
 * The spread order encodes precedence explicitly: `process.env` first, the
 * secrets overlay second, so a materialized secret overrides an environment
 * value of the same name. The library treats the returned record as the whole
 * source and never merges it with anything else.
 *
 * @returns The composed source record for a single module registration.
 */
export function buildConfigSource(): Record<string, string | undefined> {
  return { ...process.env, ...secretsOverlay() }
}
