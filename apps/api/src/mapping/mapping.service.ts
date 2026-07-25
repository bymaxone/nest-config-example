/**
 * @fileoverview Derives the path -> environment-variable table straight from the
 * schema, so the mapping is always the source of truth and never a hand-kept
 * duplicate. It walks exactly the two levels the library's dot-path convention
 * uses: each `namespace.leaf` becomes one row carrying its derived (or
 * overridden) variable name, coerced type, default presence, and override flag.
 * The deeper diagnostics group therefore appears as the single `nested.diagnostics`
 * leaf, honestly reflecting that the library maps it to one `NESTED_DIAGNOSTICS`
 * name and never descends further.
 * @layer Service
 */

import { Injectable } from '@nestjs/common'
import { z } from 'zod'

import { isRecord } from '../common/is-record.js'
import { envSchema } from '../config/env.schema.js'

/** One row of the path -> environment-variable mapping table. */
export interface MappingRow {
  /** The two-level `namespace.leaf` configuration path. */
  readonly path: string
  /** The resolved environment variable name (derived or `.meta({ env })` override). */
  readonly variable: string
  /** The coerced leaf type: string, number, boolean, enum, url, email, or object. */
  readonly type: string
  /** Whether the leaf declares a default. */
  readonly hasDefault: boolean
  /**
   * Whether the leaf may be absent from the validated configuration.
   *
   * Distinct from `hasDefault`: a leaf with a default is never absent (the
   * default fills it), while an `.optional()` leaf carries no default and still
   * validates when its variable is unset. Only a leaf that is neither has to be
   * supplied, so `hasDefault === false && optional === false` is the one
   * combination that means "required".
   */
  readonly optional: boolean
  /** Whether the variable name comes from a `.meta({ env })` override. */
  readonly overridden: boolean
}

/**
 * Read a JSON-schema node's `properties` map, tolerating a malformed node.
 *
 * The two guards keep the walk total: a node that is not a record, or one whose
 * `properties` is not a record, yields an empty map instead of throwing. The
 * schema Zod emits always satisfies both, so the empty-map fallbacks are only
 * reached by a directly supplied malformed node.
 *
 * @param schema - A candidate JSON-schema node (the root or a namespace node).
 * @returns The node's `properties` map, or an empty record when absent.
 */
export function readProperties(schema: unknown): Record<string, unknown> {
  if (!isRecord(schema)) return {}
  return isRecord(schema.properties) ? schema.properties : {}
}

/** Insert an underscore at each camelCase boundary of a single path segment. */
function camelToSnake(segment: string): string {
  return segment.replace(/([a-z0-9])([A-Z])/g, '$1_$2')
}

/** Derive the deterministic SCREAMING_SNAKE_CASE variable name for a path. */
function toEnvName(namespace: string, leaf: string): string {
  return [namespace, leaf].map(camelToSnake).join('_').toUpperCase()
}

/** Classify a leaf's JSON-schema node into the mapping's coarse type label. */
function classifyType(leaf: Record<string, unknown>): string {
  if ('enum' in leaf) return 'enum'
  if (leaf.format === 'uri') return 'url'
  if (leaf.format === 'email') return 'email'
  const type = leaf.type
  if (type === 'integer' || type === 'number') return 'number'
  if (type === 'boolean') return 'boolean'
  if (type === 'object') return 'object'
  return 'string'
}

/**
 * Read a namespace node's JSON-schema `required` list.
 *
 * Zod emits the list from the schema's output type, so a leaf carrying a
 * default stays required (validation always produces it) and only an
 * `.optional()` leaf is left out. A malformed node, or one whose `required` is
 * not an array of strings, yields an empty list, which classifies its leaves as
 * optional rather than throwing.
 *
 * @param node - A candidate namespace JSON-schema node.
 * @returns The namespace's required leaf names.
 */
export function readRequired(node: unknown): readonly string[] {
  if (!isRecord(node) || !Array.isArray(node.required)) return []
  return node.required.filter((name): name is string => typeof name === 'string')
}

/**
 * Build one mapping row from a leaf's JSON-schema node.
 *
 * A non-record node degrades to an empty schema, so the row still derives its
 * variable name and reports the default coarse type rather than throwing; the
 * real schema always supplies a record, so that fallback is only reached by a
 * directly supplied malformed node.
 *
 * @param namespace - The leaf's owning namespace segment.
 * @param leaf - The leaf segment within the namespace.
 * @param node - The leaf's JSON-schema node.
 * @param required - The owning namespace's required leaf names.
 * @returns The derived mapping row for the `namespace.leaf` path.
 */
export function buildRow(
  namespace: string,
  leaf: string,
  node: unknown,
  required: readonly string[] = [],
): MappingRow {
  const schema = isRecord(node) ? node : {}
  const override = typeof schema.env === 'string' ? schema.env : undefined
  return {
    path: `${namespace}.${leaf}`,
    variable: override ?? toEnvName(namespace, leaf),
    type: classifyType(schema),
    hasDefault: 'default' in schema,
    optional: !required.includes(leaf),
    overridden: override !== undefined,
  }
}

/** Walk the schema's two levels and produce the mapping rows in schema order. */
function deriveMappingRows(): MappingRow[] {
  // The envSchema is fully JSON-representable, so the unrepresentable-handling
  // option is inert here: the default and the 'any' setting produce identical
  // output. It is a forward-looking safeguard against a future unrepresentable
  // leaf, not observable behavior, hence its literal mutants are equivalent.
  // Stryker disable next-line ObjectLiteral,StringLiteral: inert forward-looking safeguard, see comment above
  const namespaces = readProperties(z.toJSONSchema(envSchema, { unrepresentable: 'any' }))
  const rows: MappingRow[] = []
  for (const [namespace, namespaceNode] of Object.entries(namespaces)) {
    const required = readRequired(namespaceNode)
    for (const [leaf, leafNode] of Object.entries(readProperties(namespaceNode))) {
      rows.push(buildRow(namespace, leaf, leafNode, required))
    }
  }
  return rows
}

/**
 * Serves the schema-derived path -> environment-variable mapping table.
 */
@Injectable()
export class MappingService {
  /** Derived once at construction: the schema is static, so are its rows. */
  private readonly rows: readonly MappingRow[] = deriveMappingRows()

  /**
   * Return the mapping rows in deterministic schema order.
   *
   * @returns The frozen list of `namespace.leaf` mapping rows.
   */
  public getRows(): readonly MappingRow[] {
    return this.rows
  }
}
