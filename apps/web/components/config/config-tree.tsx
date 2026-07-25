/**
 * @fileoverview Renders an arbitrarily nested configuration tree as a
 * collapsible, monospace outline. Values are rendered exactly as the API sends
 * them; masked secrets already arrive as the app's mask placeholder, so no
 * client-side masking logic exists here.
 *
 * Reused by both the Overview page (`GET /config/tree`, raw leaf values) and
 * the Access page (`GET /access/all`, leaves shaped as `{ value, runtimeType }`):
 * a node whose only two keys are `value` and `runtimeType` is treated as an
 * annotated leaf rather than a further nesting level.
 * @layer components/config
 */

'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

import { formatAnnotatedValue, formatConfigValue } from '@/lib/format-config-value'
import { cn } from '@/lib/utils'

/** The placeholder the API sends for a masked secret leaf. */
const MASK_VALUE = '********'

/** Horizontal indent, in pixels, added per nesting depth level. */
const INDENT_PER_DEPTH_PX = 16

/** Extra indent, in pixels, a leaf row gets beyond its group's own indent. */
const LEAF_EXTRA_INDENT_PX = 20

/** Narrow an unknown value to a plain, enumerable record. */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** An annotated leaf from `GET /access/all`: a value plus its runtime type. */
interface AnnotatedLeaf {
  readonly value: unknown
  readonly runtimeType: string
}

/** Detect a node shaped exactly like an annotated leaf, not a nested group. */
function asAnnotatedLeaf(value: unknown): AnnotatedLeaf | undefined {
  if (!isPlainRecord(value)) return undefined
  const keys = Object.keys(value).sort()
  if (keys.length !== 2 || keys[0] !== 'runtimeType' || keys[1] !== 'value') return undefined
  return { value: value['value'], runtimeType: value['runtimeType'] as string }
}

interface LeafRowProps {
  readonly label: string
  readonly value: unknown
  readonly runtimeType?: string | undefined
  readonly depth: number
}

/** A single leaf row: label, value, and an optional runtime-type badge. */
function LeafRow({ label, value, runtimeType, depth }: LeafRowProps) {
  return (
    <div
      className="flex items-baseline gap-2 rounded-sm px-2 py-1 font-mono text-sm"
      style={{ paddingLeft: `${depth * INDENT_PER_DEPTH_PX + LEAF_EXTRA_INDENT_PX}px` }}
    >
      <span className="text-[rgba(255,255,255,0.55)]">{label}:</span>
      <span className={cn('text-[#ff9d6c]', value === MASK_VALUE && 'italic text-[#ff6224]')}>
        {runtimeType === undefined
          ? formatConfigValue(value)
          : formatAnnotatedValue(value, runtimeType)}
      </span>
      {runtimeType !== undefined && (
        <span className="rounded-full border border-[rgba(255,255,255,0.1)] px-1.5 py-0 text-[10px] uppercase tracking-wide text-[rgba(255,255,255,0.4)]">
          {runtimeType}
        </span>
      )}
    </div>
  )
}

interface TreeNodeProps {
  readonly label: string
  readonly value: unknown
  /** Nesting depth, used only to indent child rows. */
  readonly depth: number
}

/** One node of the tree: a collapsible group, an annotated leaf, or a plain leaf. */
function TreeNode({ label, value, depth }: TreeNodeProps) {
  const [open, setOpen] = useState(true)

  const annotated = asAnnotatedLeaf(value)
  if (annotated !== undefined) {
    return (
      <LeafRow
        label={label}
        value={annotated.value}
        runtimeType={annotated.runtimeType}
        depth={depth}
      />
    )
  }

  if (isPlainRecord(value)) {
    const entries = Object.entries(value)
    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="flex w-full items-center gap-1 rounded-sm px-2 py-1 text-left font-mono text-sm text-[rgba(255,255,255,0.85)] hover:bg-[rgba(255,255,255,0.05)]"
          style={{ paddingLeft: `${depth * INDENT_PER_DEPTH_PX}px` }}
          aria-expanded={open}
        >
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[rgba(255,255,255,0.4)]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[rgba(255,255,255,0.4)]" />
          )}
          {label}
        </button>
        {open && (
          <div>
            {entries.map(([key, child]) => (
              <TreeNode key={key} label={key} value={child} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return <LeafRow label={label} value={value} depth={depth} />
}

interface ConfigTreeProps {
  /** The tree to render, typically the response of `/config/tree` or `/access/all`. */
  readonly tree: Record<string, unknown>
}

/**
 * Render a configuration tree as a collapsible, monospace outline.
 *
 * @param props - The component props.
 * @param props.tree - The tree to render.
 */
export function ConfigTree({ tree }: ConfigTreeProps) {
  return (
    <div className="space-y-0.5">
      {Object.entries(tree).map(([key, value]) => (
        <TreeNode key={key} label={key} value={value} depth={0} />
      ))}
    </div>
  )
}
