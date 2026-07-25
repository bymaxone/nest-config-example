/**
 * @fileoverview The Overview page's health strip: status, validation duration,
 * namespace count, leaf count, and the strict flag, each as a small glass tile.
 * @layer components/config
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface MetricTilesProps {
  /** API liveness status, or `undefined` while loading. */
  readonly status: 'up' | 'down' | undefined
  /** Boot-recorded validation duration in milliseconds. */
  readonly validationDurationMs: number | undefined
  /** Count of top-level configuration namespaces. */
  readonly namespaceCount: number | undefined
  /** Count of two-level configuration leaves. */
  readonly leafCount: number | undefined
  /** Whether the app registered its config module in strict mode. */
  readonly strict: boolean | undefined
}

/** One tile's static definition: label plus the value it displays. */
interface Tile {
  readonly label: string
  readonly value: React.ReactNode
}

/**
 * Render the Overview page's five-tile health strip.
 *
 * @param props - The metric values, each `undefined` while its query loads.
 */
export function MetricTiles({
  status,
  validationDurationMs,
  namespaceCount,
  leafCount,
  strict,
}: MetricTilesProps) {
  const tiles: readonly Tile[] = [
    {
      label: 'API status',
      value: (
        <Badge variant={status === 'up' ? 'default' : 'outline'}>{status ?? 'checking'}</Badge>
      ),
    },
    { label: 'Validation', value: formatMs(validationDurationMs) },
    { label: 'Namespaces', value: namespaceCount ?? '—' },
    { label: 'Leaves', value: leafCount ?? '—' },
    {
      label: 'Strict mode',
      value: (
        <Badge variant={strict === true ? 'default' : 'secondary'}>{formatStrict(strict)}</Badge>
      ),
    },
  ]

  return (
    // Five tiles divide evenly only at the widest breakpoint, so the last one
    // spans the full row below `sm` rather than sitting beside an empty cell.
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {tiles.map((tile) => (
        <Card key={tile.label} className="max-sm:last:col-span-2">
          <CardHeader className="p-4 pb-0">
            <CardTitle className="text-xs font-normal uppercase tracking-wide text-[rgba(255,255,255,0.45)]">
              {tile.label}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2 font-mono text-lg text-[rgba(255,255,255,0.9)]">
            {tile.value}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/** Format a validation duration in milliseconds, or a placeholder while loading. */
function formatMs(durationMs: number | undefined): string {
  return durationMs === undefined ? '—' : `${durationMs.toFixed(2)} ms`
}

/** Format the strict flag as its short label, or a placeholder while loading. */
function formatStrict(strict: boolean | undefined): string {
  if (strict === undefined) return '—'
  return strict ? 'strict' : 'non-strict'
}
