/**
 * @fileoverview The two-column definition list the composition cards share to
 * render a resolved option set, so both read identically.
 * @layer components/composition
 */

/** One term/value pair rendered by {@link DetailList}. */
export interface DetailRow {
  /** The term shown in the muted left column. */
  readonly term: string
  /** The rendered value shown in the right column. */
  readonly value: React.ReactNode
}

interface DetailListProps {
  readonly rows: readonly DetailRow[]
}

/**
 * Render term/value pairs as a monospace definition list.
 *
 * @param props - The component props.
 * @param props.rows - The pairs to render, in display order.
 */
export function DetailList({ rows }: DetailListProps) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-sm">
      {rows.map((row) => (
        <div key={row.term} className="contents">
          <dt className="text-[rgba(255,255,255,0.45)]">{row.term}</dt>
          <dd className="min-w-0 break-words">{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}
