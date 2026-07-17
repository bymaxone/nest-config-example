/**
 * @fileoverview Display-side masking of secret configuration leaves. This is an
 * APPLICATION policy, not a feature of `@bymax-one/nest-config`: the library's
 * only value-related guarantee is that its validation error reports are
 * value-free. Rendering the valid, running configuration is the application's
 * own choice, so hiding the leaves this app classifies as secrets is done here,
 * in app code, and must never be attributed to the library.
 * @layer Utility
 */

import { isRecord } from './is-record.js'

/** The placeholder rendered in place of a secret leaf value. */
export const MASK = '********'

/**
 * The dot-paths this application classifies as secrets.
 *
 * An explicit, greppable list rather than a naming heuristic, so adding a secret
 * leaf is a deliberate edit. This classification is application policy; the
 * library neither defines nor enforces it.
 */
export const SECRET_PATHS: readonly string[] = ['auth.jwtSecret']

/**
 * Recursively rebuild a node, masking any leaf whose full dot-path is a secret.
 *
 * @param node - The current subtree or leaf value.
 * @param path - The dot-path accumulated to reach `node`.
 * @param secrets - The set of secret dot-paths to mask.
 * @returns A new value; records are rebuilt, leaves are returned unchanged.
 */
function maskNode(node: unknown, path: string, secrets: ReadonlySet<string>): unknown {
  if (!isRecord(node)) return node
  const rebuilt: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(node)) {
    const childPath = path === '' ? key : `${path}.${key}`
    rebuilt[key] = secrets.has(childPath) ? MASK : maskNode(value, childPath, secrets)
  }
  return rebuilt
}

/**
 * Return a structural copy of a config tree with secret leaves masked.
 *
 * The input is never mutated: a fresh object graph is built, so passing the
 * deep-frozen config straight from `getAll()` is safe. Masking matches by full
 * dot-path, so only the classified leaves are hidden and the tree keeps its
 * exact shape.
 *
 * @param tree - The configuration tree to mask (typically the frozen root).
 * @param secretPaths - The dot-paths to replace with {@link MASK}.
 * @returns A new tree structurally identical to the input with secrets masked.
 */
export function maskConfigTree(
  tree: object,
  secretPaths: readonly string[],
): Record<string, unknown> {
  const masked = maskNode(tree, '', new Set(secretPaths))
  return isRecord(masked) ? masked : {}
}
