/**
 * @fileoverview Single source for how a mapping row's presence rules are worded,
 * shared by the Overview and Mapping tables and by the `.env` skeleton export so
 * the three surfaces can never disagree about whether a variable must be set.
 * @layer lib
 */

import type { MappingRow } from '@/lib/api-client'

/** How a leaf is populated when its environment variable is unset. */
export type LeafPresence = 'default' | 'optional' | 'required'

/**
 * Classify how a leaf behaves when its environment variable is absent.
 *
 * The three cases are distinct and were previously collapsed into two: a leaf
 * carrying a default falls back to it, an `.optional()` leaf simply stays
 * undefined, and only a leaf that is neither has to be supplied for the process
 * to boot.
 *
 * @param row - The mapping row to classify.
 * @returns The leaf's presence classification.
 */
export function classifyLeafPresence(row: MappingRow): LeafPresence {
  if (row.hasDefault) return 'default'
  return row.optional ? 'optional' : 'required'
}

/** Short table-cell wording per presence class. */
const TABLE_LABELS: Record<LeafPresence, string> = {
  default: 'has default',
  optional: 'optional',
  required: 'required',
}

/** Longer `.env` comment wording per presence class. */
const COMMENT_LABELS: Record<LeafPresence, string> = {
  default: 'has a default',
  optional: 'optional',
  required: 'required',
}

/**
 * Render a mapping row's presence as a table-cell label.
 *
 * @param row - The mapping row to label.
 * @returns The short label shown in the mapping and environment tables.
 */
export function leafPresenceLabel(row: MappingRow): string {
  return TABLE_LABELS[classifyLeafPresence(row)]
}

/**
 * Render a mapping row's presence as the wording used in a `.env` comment.
 *
 * @param row - The mapping row to describe.
 * @returns The phrase embedded in the generated `.env` skeleton comment.
 */
export function leafPresenceComment(row: MappingRow): string {
  return COMMENT_LABELS[classifyLeafPresence(row)]
}
