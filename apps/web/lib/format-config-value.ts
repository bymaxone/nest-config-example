/**
 * @fileoverview Shared formatting for a single configuration leaf value,
 * reused everywhere a resolved value is rendered as text: the Overview and
 * Access pages' `ConfigTree`, and the Access page's `GetRunner`.
 * @layer lib
 */

/**
 * Render a single leaf value in a stable, readable textual form.
 *
 * @param value - The resolved leaf value, as returned by the API.
 * @returns `'null'` for a null leaf, the string itself for a string leaf, or
 * the JSON-stringified form of any other value.
 */
export function formatConfigValue(value: unknown): string {
  if (value === null) return 'null'
  if (typeof value === 'string') return value
  return JSON.stringify(value)
}
