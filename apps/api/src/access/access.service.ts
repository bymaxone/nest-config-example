/**
 * @fileoverview The typed access surface over the validated configuration:
 * dot-path `get`/`has`, the annotated full tree, and the deep-freeze mutation
 * probe. An HTTP request path arrives as a plain string, which can never
 * satisfy `ConfigService.get`'s compile-time `Path<T>` constraint; the
 * compile-time inference contract itself is pinned separately, with literal
 * strings, in `inference.probe.ts`. This service instead resolves a runtime
 * path against the schema-derived whitelist from `MappingService` and then
 * walks the same frozen root `ConfigService.getAll()` returns, by iterating
 * entries rather than indexing with a non-literal key, matching the library's
 * own internal resolution style.
 * @layer Service
 */

import { ConfigService } from '@bymax-one/nest-config'
import { Inject, Injectable, NotFoundException } from '@nestjs/common'

import { isRecord } from '../common/is-record.js'
import { MASK, SECRET_PATHS } from '../common/mask.js'
import type { AppConfig } from '../config/env.schema.js'
import type { MappingRow } from '../mapping/mapping.service.js'
import { MappingService } from '../mapping/mapping.service.js'

/** The result of resolving a single dot-path through `GET /access/get`. */
export interface AccessValueResult {
  /** The requested `namespace.leaf` dot-path. */
  readonly path: string
  /** The resolved value, masked when the path is classified as a secret. */
  readonly value: unknown
  /** The `typeof` of the resolved value, reported for the Access page. */
  readonly runtimeType: string
}

/** One annotated leaf in the `GET /access/all` masked, typed tree. */
export interface AnnotatedLeaf {
  /** The resolved value, masked when the leaf is classified as a secret. */
  readonly value: unknown
  /** The `typeof` of the resolved value. */
  readonly runtimeType: string
}

/** The full annotated tree returned by `GET /access/all`. */
export type AnnotatedTree = Record<string, Record<string, AnnotatedLeaf>>

/** The result of the deep-freeze mutation probe, `POST /access/mutate`. */
export interface MutationProbeResult {
  /**
   * Whether the mutation attempt threw. Under the deep-freeze contract this is
   * expected to be `true`; it is `false` only if immutability regresses, in
   * which case the probe rolls the value back before returning.
   */
  readonly threw: boolean
  /** The caught error's `name`, expected `TypeError`. */
  readonly errorName: string
  /** The caught error's value-free message. */
  readonly message: string
  /** Whether a full snapshot comparison found the tree unchanged. */
  readonly valueUnchanged: boolean
}

/**
 * Split a `namespace.leaf` path into its two segments at the first dot.
 *
 * Splitting at the first separator keeps both segments plain strings under
 * `noUncheckedIndexedAccess` with no cast or non-null assertion: a path with no
 * dot yields an empty leaf, and any dot beyond the first stays inside the leaf.
 * Every whitelisted {@link MappingRow.path} has exactly one dot, so production
 * inputs always take the two-segment branch.
 *
 * @param path - The dot-path to split.
 * @returns The namespace and leaf segments.
 */
export function splitTwoLevelPath(path: string): readonly [namespace: string, leaf: string] {
  const separator = path.indexOf('.')
  if (separator === -1) return [path, '']
  return [path.slice(0, separator), path.slice(separator + 1)]
}

/**
 * Resolve a `namespace.leaf` dot-path against an unknown tree.
 *
 * Iterates entries at each level instead of indexing with a non-literal key,
 * so no runtime string ever becomes a dynamic property-access sink. The
 * record guards keep the walk total over any input; production always passes
 * the frozen configuration, so a malformed level is only reached in tests.
 *
 * @param tree - The candidate root, typically the frozen configuration.
 * @param path - The two-segment dot-path to resolve.
 * @returns The resolved leaf value, or `undefined` when a segment or level is absent.
 */
export function readTwoLevelPath(tree: unknown, path: string): unknown {
  const [namespace, leaf] = splitTwoLevelPath(path)
  if (!isRecord(tree)) return undefined
  const group = Object.entries(tree).find(([key]) => key === namespace)?.[1]
  if (!isRecord(group)) return undefined
  return Object.entries(group).find(([key]) => key === leaf)?.[1]
}

/**
 * Serves typed dot-path access, presence checks, the annotated tree, and the
 * immutability mutation probe over the validated configuration.
 */
@Injectable()
export class AccessService {
  /** The schema-derived set of valid `namespace.leaf` paths. */
  private readonly knownPaths: ReadonlySet<string>
  /** The schema-derived rows, reused to build the annotated tree in order. */
  private readonly rows: readonly MappingRow[]

  public constructor(
    @Inject(ConfigService) private readonly config: ConfigService<AppConfig>,
    @Inject(MappingService) mapping: MappingService,
  ) {
    this.rows = mapping.getRows()
    this.knownPaths = new Set(this.rows.map((row) => row.path))
  }

  /**
   * Resolve a single dot-path to its value and runtime type.
   *
   * @param path - The requested `namespace.leaf` dot-path.
   * @returns The path, its (possibly masked) value, and its runtime type. An
   * optional leaf that resolves to `undefined` is reported as `null` so the
   * `value` field is always present over JSON, with `runtimeType` still
   * `'undefined'`.
   * @throws NotFoundException when the path is not in the schema-derived whitelist.
   */
  public getValue(path: string): AccessValueResult {
    const raw = this.resolveKnownPath(path)
    return { path, value: this.applyMask(path, raw) ?? null, runtimeType: typeof raw }
  }

  /**
   * Report whether a dot-path resolves to a defined value.
   *
   * @param path - The requested `namespace.leaf` dot-path.
   * @returns True when the resolved value is not `undefined`.
   * @throws NotFoundException when the path is not in the schema-derived whitelist.
   */
  public hasValue(path: string): boolean {
    return this.resolveKnownPath(path) !== undefined
  }

  /**
   * Build the masked configuration tree annotated with each leaf's runtime type.
   *
   * @returns The tree, distinct from `/config/tree` by carrying `runtimeType`
   * alongside every leaf's (possibly masked) value. An optional leaf that
   * resolves to `undefined` carries `value: null` with `runtimeType: 'undefined'`
   * so every leaf keeps both keys over JSON.
   */
  public getAllAnnotated(): AnnotatedTree {
    const root = this.config.getAll()
    const tree: AnnotatedTree = {}
    for (const row of this.rows) {
      const [namespace, leaf] = splitTwoLevelPath(row.path)
      const raw = readTwoLevelPath(root, row.path)
      const group = (tree[namespace] ??= {})
      group[leaf] = { value: this.applyMask(row.path, raw) ?? null, runtimeType: typeof raw }
    }
    return tree
  }

  /**
   * Attempt to mutate a nested, non-secret leaf of the frozen configuration.
   *
   * The assignment targets `server.port`, a plain (non-readonly-typed) nested
   * property, so it compiles without any cast; at runtime the leaf's owning
   * object is deep-frozen, and ESM's implicit strict mode turns the rejected
   * write into a thrown `TypeError` instead of a silent no-op. The original leaf
   * value is captured first: should the deep-freeze guarantee ever regress and
   * the write silently succeed, it is restored before returning, so the probe
   * demonstrates the immutability contract without ever leaving process-wide
   * configuration mutated. A full before/after snapshot comparison, not just the
   * targeted leaf, then confirms the whole tree stayed byte-identical.
   *
   * @returns Whether the attempt threw, the caught error's name and message,
   * and whether the configuration snapshot is unchanged.
   */
  public attemptMutation(): MutationProbeResult {
    const root = this.config.getAll()
    const snapshotBefore = JSON.stringify(root)
    const originalPort = root.server.port
    let threw = false
    let errorName = ''
    let message = ''

    try {
      root.server.port = 0
    } catch (error) {
      threw = true
      if (error instanceof Error) {
        errorName = error.name
        message = error.message
      }
    }

    if (!threw) root.server.port = originalPort

    const snapshotAfter = JSON.stringify(this.config.getAll())
    return { threw, errorName, message, valueUnchanged: snapshotAfter === snapshotBefore }
  }

  /** Resolve a path after confirming whitelist membership, or reject with 404. */
  private resolveKnownPath(path: string): unknown {
    if (!this.knownPaths.has(path)) throw new NotFoundException(`unknown path: ${path}`)
    return readTwoLevelPath(this.config.getAll(), path)
  }

  /** Replace a classified-secret path's value with the shared mask placeholder. */
  private applyMask(path: string, raw: unknown): unknown {
    return SECRET_PATHS.includes(path) ? MASK : raw
  }
}
