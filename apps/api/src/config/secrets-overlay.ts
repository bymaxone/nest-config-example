/**
 * @fileoverview A stand-in for a secrets-manager materialization. In a real
 * deployment this record would be fetched from a vault or KMS at boot; here it
 * returns clearly-labeled fake development values so the example never depends
 * on real secrets. It exists only to demonstrate caller-owned source
 * composition: the module registration decides precedence by spreading this
 * record over `process.env`, and the library performs no merging of its own.
 * @layer Config
 */

/**
 * Return the fake secrets this service would receive from a secrets manager.
 *
 * The keys are `SCREAMING_SNAKE_CASE` environment variable names so the record
 * composes directly with `process.env`. Values are obvious non-production
 * placeholders and are never real credentials. Precedence is entirely the
 * caller's concern: whoever spreads this record after `process.env` makes it
 * win, and spreading it before makes `process.env` win.
 *
 * @returns A string-keyed record of materialized secret values.
 */
export function secretsOverlay(): Record<string, string> {
  return {
    AUTH_JWT_SECRET: 'dev-only-fake-jwt-secret-000000000000000000',
  }
}
