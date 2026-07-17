/**
 * @fileoverview The Mapping Explorer's sortable table: path, variable, type,
 * default presence, and an override flag, with a namespace filter and a
 * highlighted style for legacy-override rows.
 * @layer components/mapping
 */

'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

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
import type { MappingRow } from '@/lib/api-client'

/** The sortable columns of the mapping table. */
type SortKey = 'path' | 'variable' | 'type'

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

/** Sort a copy of the rows by the given column, ascending. */
function sortRows(rows: readonly MappingRow[], key: SortKey): MappingRow[] {
  return [...rows].sort((a, b) => a[key].localeCompare(b[key]))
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
  readonly onSort: (key: SortKey) => void
}

/** One sortable column header: label, sort toggle button, and direction chevron. */
function SortableColumnHead({ label, active, onSort }: SortableColumnHeadProps) {
  return (
    <TableHead aria-sort={active ? 'ascending' : 'none'}>
      <button type="button" onClick={() => onSort(label)} className="flex items-center gap-1">
        {label}
        {active ? (
          <ChevronUp className="h-3 w-3" />
        ) : (
          <ChevronDown className="h-3 w-3 opacity-30" />
        )}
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

  const namespaces = useMemo(() => deriveNamespaces(rows), [rows])
  const filtered = useMemo(
    () =>
      namespace === undefined ? rows : rows.filter((row) => row.path.startsWith(`${namespace}.`)),
    [rows, namespace],
  )
  const sorted = useMemo(() => sortRows(filtered, sortKey), [filtered, sortKey])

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
                onSort={setSortKey}
              />
            ))}
            <TableHead>Default</TableHead>
            <TableHead>Override</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row) => (
            <TableRow key={row.path} className={cn(row.overridden && 'bg-[rgba(255,98,36,0.06)]')}>
              <TableCell className="font-mono text-[rgba(255,255,255,0.6)]">{row.path}</TableCell>
              <TableCell className="font-mono">{row.variable}</TableCell>
              <TableCell>{row.type}</TableCell>
              <TableCell>{row.hasDefault ? 'yes' : 'required'}</TableCell>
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
