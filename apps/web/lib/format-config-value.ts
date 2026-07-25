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
  // Explicit for readability; `JSON.stringify(null)` already yields 'null', so
  // removing this guard is behavior-equivalent (null falls through to the
  // stringify branch below), which is why its mutant cannot be killed.
  // Stryker disable next-line ConditionalExpression: equivalent, JSON.stringify(null) also yields 'null'
  if (value === null) return 'null'
  if (typeof value === 'string') return value
  if (typeof value === 'bigint') return value.toString()
  return JSON.stringify(value) ?? 'undefined'
}

/**
 * Render a leaf that arrives with its own runtime-type annotation.
 *
 * `undefined` has no JSON representation, so the API sends an absent optional
 * leaf as `value: null` and reports the real type separately. Rendering the
 * transported `null` verbatim would show a value the library never produces, so
 * the annotation wins: an `'undefined'` runtime type is displayed as
 * `undefined` regardless of the placeholder carrying it.
 *
 * @param value - The transported leaf value.
 * @param runtimeType - The `typeof` the API observed before serialization.
 * @returns The value's display text.
 */
export function formatAnnotatedValue(value: unknown, runtimeType: string): string {
  return runtimeType === 'undefined' ? 'undefined' : formatConfigValue(value)
}
