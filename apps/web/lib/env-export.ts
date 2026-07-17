/**
 * @fileoverview Pure generator turning the mapping table into a commented
 * `.env` skeleton, the same shape as `apps/api/.env.example`: one comment line
 * documenting the path, type, and default/override status, followed by the
 * bare `VARIABLE=` assignment. This module has no side effects (no clipboard,
 * no DOM); `CopyEnvButton` calls it and writes the result to the clipboard.
 * @layer lib
 */

import type { MappingRow } from '@/lib/api-client'

/** Build one row's comment line: path, type, default presence, and override note. */
function buildComment(row: MappingRow): string {
  const defaultNote = row.hasDefault ? 'has a default' : 'required'
  const overrideNote = row.overridden ? ', legacy env override' : ''
  return `# ${row.path} - ${row.type} (${defaultNote}${overrideNote})`
}

/** Build one row's two-line `.env` block: the comment, then the bare assignment. */
function buildBlock(row: MappingRow): string {
  return `${buildComment(row)}\n${row.variable}=`
}

/**
 * Generate a commented `.env` skeleton from the mapping rows.
 *
 * @param rows - The mapping rows, typically in schema order.
 * @returns A newline-joined skeleton: one comment plus one bare assignment per
 * row, separated by a blank line between rows. Returns an empty string for an
 * empty input.
 */
export function generateEnvSkeleton(rows: readonly MappingRow[]): string {
  return rows.map(buildBlock).join('\n\n')
}
