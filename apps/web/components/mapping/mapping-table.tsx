/**
 * @fileoverview The Mapping Explorer's sortable table: path, variable, type,
 * default presence, and an override flag, with a namespace filter and a
 * highlighted style for legacy-override rows.
 * @layer components/mapping
 */

'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { leafPresenceLabel } from '@/lib/leaf-presence'
import type { MappingRow } from '@/lib/api-client'

/** The sortable columns of the mapping table. */
type SortKey = 'path' | 'variable' | 'type'

/** The direction a sortable column is currently ordered in. */
type SortDirection = 'asc' | 'desc'

interface MappingTableProps {
  /** The full mapping rows to render, filtered and sorted client-side. */
  readonly rows: readonly MappingRow[]
}

/** Take the namespace segment of a path: everything before the first dot, or the whole path. */
function namespaceOf(path: string): string {
  const dot = path.indexOf('.')
  return dot === -1 ? path : path.slice(0, dot)
}

/** Derive the sorted, namespace-unique list of namespaces present in the rows. */
function deriveNamespaces(rows: readonly MappingRow[]): readonly string[] {
  const namespaces = new Set(rows.map((row) => namespaceOf(row.path)))
  return [...namespaces].sort()
}

/** Sort a copy of the rows by the given column in the given direction. */
function sortRows(
  rows: readonly MappingRow[],
  key: SortKey,
  direction: SortDirection,
): MappingRow[] {
  const factor = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => factor * a[key].localeCompare(b[key]))
}

interface NamespaceFilterProps {
  readonly namespaces: readonly string[]
  readonly active: string | undefined
  readonly onChange: (namespace: string | undefined) => void
}

/** The "all" chip plus one toggle chip per namespace present in the rows. */
function NamespaceFilter({ namespaces, active, onChange }: NamespaceFilterProps) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by namespace">
      <button type="button" aria-pressed={active === undefined} onClick={() => onChange(undefined)}>
        <Badge variant={active === undefined ? 'default' : 'outline'}>all</Badge>
      </button>
      {namespaces.map((ns) => (
        <button key={ns} type="button" aria-pressed={active === ns} onClick={() => onChange(ns)}>
          <Badge variant={active === ns ? 'default' : 'outline'}>{ns}</Badge>
        </button>
      ))}
    </div>
  )
}

interface SortableColumnHeadProps {
  readonly label: SortKey
  readonly active: boolean
  readonly direction: SortDirection
  readonly onSort: (key: SortKey) => void
}

/**
 * One sortable column header: label, sort toggle button, and direction chevron.
 *
 * The button carries its own `uppercase` because a `<button>` resets
 * `text-transform` in the user-agent stylesheet, which would otherwise leave
 * the sortable headers lowercase next to the plain ones in the same row.
 */
function SortableColumnHead({ label, active, direction, onSort }: SortableColumnHeadProps) {
  const ariaSort = direction === 'asc' ? 'ascending' : 'descending'

  return (
    <TableHead aria-sort={active ? ariaSort : 'none'}>
      <button
        type="button"
        onClick={() => onSort(label)}
        className="flex items-center gap-1 uppercase tracking-wider"
      >
        {label}
        {active && direction === 'asc' && <ChevronUp className="h-3 w-3" />}
        {active && direction === 'desc' && <ChevronDown className="h-3 w-3" />}
        {!active && <ChevronsUpDown className="h-3 w-3 opacity-30" />}
      </button>
    </TableHead>
  )
}

/**
 * Render the mapping table with a namespace filter and sortable columns.
 *
 * @param props - The component props.
 * @param props.rows - The full mapping rows.
 */
export function MappingTable({ rows }: MappingTableProps) {
  const [namespace, setNamespace] = useState<string | undefined>(undefined)
  const [sortKey, setSortKey] = useState<SortKey>('path')
  const [direction, setDirection] = useState<SortDirection>('asc')

  /**
   * Re-sorting the active column flips its direction; a new column starts ascending.
   *
   * The flip is a functional update so it derives from the direction React is
   * about to commit rather than from the one captured when this handler was
   * created, which keeps two clicks batched into a single render from
   * collapsing into one flip.
   */
  const handleSort = (key: SortKey): void => {
    if (key === sortKey) {
      setDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setDirection('asc')
  }

  const namespaces = useMemo(() => deriveNamespaces(rows), [rows])
  const filtered = useMemo(
    () =>
      namespace === undefined ? rows : rows.filter((row) => row.path.startsWith(`${namespace}.`)),
    [rows, namespace],
  )
  const sorted = useMemo(
    () => sortRows(filtered, sortKey, direction),
    [filtered, sortKey, direction],
  )

  return (
    <div className="space-y-3">
      <NamespaceFilter namespaces={namespaces} active={namespace} onChange={setNamespace} />

      <Table>
        <TableHeader>
          <TableRow>
            {(['path', 'variable', 'type'] as const).map((key) => (
              <SortableColumnHead
                key={key}
                label={key}
                active={sortKey === key}
                direction={direction}
                onSort={handleSort}
              />
            ))}
            <TableHead>Presence</TableHead>
            <TableHead>Override</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row) => (
            <TableRow key={row.path} className={cn(row.overridden && 'bg-[rgba(255,98,36,0.06)]')}>
              <TableCell className="font-mono text-[rgba(255,255,255,0.6)]">{row.path}</TableCell>
              <TableCell className="font-mono">{row.variable}</TableCell>
              <TableCell>{row.type}</TableCell>
              <TableCell>{leafPresenceLabel(row)}</TableCell>
              <TableCell>
                {row.overridden && <Badge variant="outline">legacy override</Badge>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
