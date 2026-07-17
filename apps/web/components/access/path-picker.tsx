/**
 * @fileoverview A dot-path picker fed by the mapping table, so every path the
 * Access runners can query is guaranteed to exist in the schema-derived
 * whitelist.
 * @layer components/access
 */

import type { MappingRow } from '@/lib/api-client'

interface PathPickerProps {
  readonly rows: readonly MappingRow[]
  readonly value: string
  readonly onChange: (path: string) => void
}

/**
 * Render a labeled select of every known configuration dot-path.
 *
 * @param props - The component props.
 * @param props.rows - The mapping rows to populate the picker from.
 * @param props.value - The currently selected path.
 * @param props.onChange - Called with the newly selected path.
 */
export function PathPicker({ rows, value, onChange }: PathPickerProps) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-[rgba(255,255,255,0.5)]">Path</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-lg border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] px-3 py-2 font-mono text-sm text-[rgba(255,255,255,0.85)]"
      >
        {rows.map((row) => (
          <option key={row.path} value={row.path}>
            {row.path}
          </option>
        ))}
      </select>
    </label>
  )
}
