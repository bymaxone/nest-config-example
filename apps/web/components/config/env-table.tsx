/**
 * @fileoverview Renders the mapping rows as the `.env` reference table: path,
 * variable, type, default presence, and an overridden badge for a
 * `.meta({ env })` legacy-name row.
 * @layer components/config
 */

import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { leafPresenceLabel } from '@/lib/leaf-presence'
import type { MappingRow } from '@/lib/api-client'

interface EnvTableProps {
  /** The mapping rows to render, in schema order. */
  readonly rows: readonly MappingRow[]
}

/**
 * Render the mapping rows as a variable-to-path reference table.
 *
 * @param props - The component props.
 * @param props.rows - The mapping rows to render.
 */
export function EnvTable({ rows }: EnvTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Variable</TableHead>
          <TableHead>Path</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Presence</TableHead>
          <TableHead>Override</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.path} className={row.overridden ? 'bg-[rgba(255,98,36,0.06)]' : ''}>
            <TableCell className="font-mono">{row.variable}</TableCell>
            <TableCell className="font-mono text-[rgba(255,255,255,0.6)]">{row.path}</TableCell>
            <TableCell>{row.type}</TableCell>
            <TableCell>{leafPresenceLabel(row)}</TableCell>
            <TableCell>
              {row.overridden && <Badge variant="outline">legacy override</Badge>}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
