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
 * @returns `'null'` for a null leaf, the string itself for a string leaf,
 * `bigint` rendered via its own `toString`, otherwise the JSON-stringified
 * form. `JSON.stringify` returns `undefined` for `undefined`, functions, and
 * symbols; those render as the literal `'undefined'`, so the return is always
 * a string.
 */
export function formatConfigValue(value: unknown): string {
  if (value === null) return 'null'
  if (typeof value === 'string') return value
  if (typeof value === 'bigint') return value.toString()
  return JSON.stringify(value) ?? 'undefined'
}
