'use strict'

/**
 * @fileoverview Jest transformer that wraps ts-jest and neutralizes the one
 * branch Istanbul can never cover: the conditional TypeScript emits for every
 * class-typed constructor parameter when `emitDecoratorMetadata` is on.
 *
 * For each injected dependency the compiler emits, inside the
 * `design:paramtypes` metadata array, an expression of the form:
 *
 *   typeof (_a = typeof Module.Class !== "undefined" && Module.Class)
 *     === "function" ? _a : Object
 *
 * Under Node the imported class binding is always defined, so the ternary
 * always takes its first arm and the `: Object` arm is unreachable. Istanbul
 * still records it as an uncovered branch, which makes an honest 100% branch
 * score impossible while decorator metadata (required by Nest's dependency
 * injection) stays on. This transformer post-processes ts-jest's output to
 * mark only that compiler-generated arm as ignorable; it never touches a
 * hand-written branch, so real gaps remain visible. Metadata emission stays
 * enabled so the injection container resolves constructors normally.
 * @layer tooling
 */

// The exact conditional TypeScript emits for a class-typed constructor
// parameter under `emitDecoratorMetadata`. The module-qualified reference may
// contain dots (for example `boot_stats_js_1.BootStats`).
const METADATA_TERNARY_RE =
  /typeof\s+\(\w+\s*=\s*typeof\s+[\w.]+\s*!==\s*"undefined"\s*&&\s*[\w.]+\)\s*===\s*"function"\s*\?\s*\w+\s*:\s*Object/g

/**
 * Prefix every compiler-emitted metadata ternary with an Istanbul ignore hint
 * so its unreachable `Object` arm stops counting against branch coverage.
 *
 * @param {string} code - Compiled JavaScript emitted by ts-jest.
 * @returns {string} The same code with the phantom branches marked ignorable.
 */
function patchCode(code) {
  return code.replace(METADATA_TERNARY_RE, '/* istanbul ignore next */ $&')
}

/**
 * Apply {@link patchCode} to a transformer result regardless of whether ts-jest
 * returned a bare string or a `{ code, map }` object.
 *
 * @param {string | { code: string; map?: string }} result - ts-jest output.
 * @param {(code: string) => string} patcher - The code patcher to apply.
 * @returns {string | { code: string; map?: string }} The patched result.
 */
function patchResult(result, patcher) {
  if (typeof result === 'string') return patcher(result)
  return { ...result, code: patcher(result.code) }
}

// Inner ts-jest transformers, memoized by their serialized config so each
// distinct config builds its transformer once.
/** @type {Map<string, import('ts-jest').TsJestTransformer>} */
const cache = new Map()

/**
 * Return a memoized ts-jest transformer for the given transformer config.
 *
 * @param {object} cfg - The ts-jest config from `options.transformerConfig`.
 * @returns {import('ts-jest').TsJestTransformer} The memoized transformer.
 */
function inner(cfg) {
  const key = JSON.stringify(cfg ?? {})
  if (!cache.has(key)) {
    const tsJest = require('ts-jest')
    cache.set(key, tsJest.default.createTransformer(cfg ?? {}))
  }
  return /** @type {import('ts-jest').TsJestTransformer} */ (cache.get(key))
}

/** @type {import('@jest/transform').SyncTransformer} */
const transformer = {
  process(sourceText, sourcePath, options) {
    const result = inner(options.transformerConfig).process(sourceText, sourcePath, options)
    return patchResult(result, patchCode)
  },

  async processAsync(sourceText, sourcePath, options) {
    const t = inner(options.transformerConfig)
    const fn = t.processAsync ?? t.process
    const result = await fn.call(t, sourceText, sourcePath, options)
    return patchResult(result, patchCode)
  },

  getCacheKey(sourceText, sourcePath, options) {
    const t = inner(options.transformerConfig)
    if (t.getCacheKey) {
      return t.getCacheKey(sourceText, sourcePath, options) + ':no-metadata-branches'
    }
    return undefined
  },

  async getCacheKeyAsync(sourceText, sourcePath, options) {
    const t = inner(options.transformerConfig)
    if (t.getCacheKeyAsync) {
      const k = await t.getCacheKeyAsync(sourceText, sourcePath, options)
      return k + ':no-metadata-branches'
    }
    if (t.getCacheKey) {
      return t.getCacheKey(sourceText, sourcePath, options) + ':no-metadata-branches'
    }
    return undefined
  },
}

module.exports = transformer
