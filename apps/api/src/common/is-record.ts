/**
 * @fileoverview A single narrowing guard for plain, non-array objects, shared
 * by the tree-walking utilities so they can descend into configuration
 * namespaces without repeating the same `typeof` and null checks.
 * @layer Utility
 */

/**
 * Narrow an unknown value to a plain string-keyed record.
 *
 * Rejects `null` and arrays so callers can safely treat the value as a nested
 * configuration group.
 *
 * @param value - The value to test.
 * @returns True when the value is a non-null, non-array object.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
