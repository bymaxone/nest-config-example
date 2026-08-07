#!/usr/bin/env node
/**
 * @fileoverview Export-usage audit: the machine-checkable contract that every
 * public export of `@bymax-one/nest-config` (the `.` server subpath and the
 * `./testing` subpath) is demonstrated somewhere under `apps/`.
 *
 * The script resolves the **installed** package exactly as a consumer would,
 * reads its `exports` map to find the shipped `.d.ts` entry for each subpath,
 * extracts every exported symbol, then word-boundary searches the `apps/`
 * source corpus with import statements and comments removed, so a symbol counts
 * only when it is genuinely referenced (a value use, a type annotation, a
 * decorator argument), never when it is merely imported or named in prose. It
 * exits 1 on any export that is neither demonstrated nor listed in
 * `.audit-ignore.json` with a stated reason. This is the enforcement behind the
 * Feature Coverage Matrix in the technical specification.
 *
 * Layer: tooling. Zero third-party dependencies (only `node:` builtins), because
 * the library is the artifact under test and the audit must not pull anything
 * else into its resolution graph.
 */

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(scriptDir, '..')
const packageName = '@bymax-one/nest-config'

/**
 * Candidate base directories for the installed `@bymax-one/nest-config` package.
 *
 * In a flat npm layout the package sits at the repo-root `node_modules`; under
 * pnpm (this repo) it is only symlinked into the consuming app's `node_modules`.
 * Both are probed so the audit runs unchanged in either layout and in CI.
 */
const libBaseCandidates = [
  join(repoRoot, 'node_modules', '@bymax-one', 'nest-config'),
  join(repoRoot, 'apps', 'api', 'node_modules', '@bymax-one', 'nest-config'),
]

/** Subpath labels whose declaration entry is resolved from the exports map. */
const subpathLabels = ['.', './testing']

/** The single corpus root searched for symbol demonstrations. */
const corpusRoot = join(repoRoot, 'apps')

// TypeScript, TSX and JS/ESM extensions: `apps/web` mixes `.mjs`/`.cjs` config
// files, so a demonstration written in JS still counts toward the audit.
const corpusExtensions = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'])
const corpusSkipDirs = new Set([
  'node_modules',
  'dist',
  '.next',
  'coverage',
  'reports',
  'test-results',
  'playwright-report',
  '.stryker-tmp',
])
const auditIgnorePath = join(repoRoot, '.audit-ignore.json')

/**
 * Resolve the installed library base directory that ships the declaration files.
 *
 * @returns The first candidate base dir whose `package.json` exists.
 * @throws {Error} When no candidate resolves: the library is not installed.
 */
function resolveLibBase() {
  for (const base of libBaseCandidates) {
    if (existsSync(join(base, 'package.json'))) {
      return base
    }
  }
  throw new Error(
    `Could not locate ${packageName}. Run \`pnpm install\` (and build the local ` +
      `../nest-config checkout) first. Looked in:\n  ${libBaseCandidates.join('\n  ')}`,
  )
}

/**
 * Resolve the shipped `.d.ts` entry for each subpath from the package exports.
 *
 * Reads the installed `package.json` and follows its `exports` map exactly as a
 * TypeScript consumer would, so the audit tracks the real published surface
 * even if the internal `dist/` layout changes.
 *
 * @param libBase - The resolved library base directory.
 * @returns An array of `{ label, filePath }` declaration entries.
 * @throws {Error} When a subpath has no resolvable `types` entry on disk.
 */
function resolveDeclarationEntries(libBase) {
  const manifest = JSON.parse(readFileSync(join(libBase, 'package.json'), 'utf8'))
  const exportsMap = manifest.exports ?? {}
  return subpathLabels.map((label) => {
    const types = resolveTypesTarget(exportsMap?.[label])
    const filePath = typeof types === 'string' ? join(libBase, types) : ''
    if (filePath === '' || !existsSync(filePath)) {
      throw new Error(
        `No declaration file resolved for subpath "${label}" from the ${packageName} ` +
          'exports map. Reinstall or rebuild the library.',
      )
    }
    return { label, filePath }
  })
}

/**
 * Escape a symbol for safe interpolation into a `RegExp` source.
 *
 * @param value - Raw identifier to escape.
 * @returns The regex-safe form.
 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Extract the exported identifier from a single `export { ... }` clause entry.
 *
 * Strips a leading `type ` modifier and, for `A as B` aliases, returns the
 * exported name `B` (the identifier consumers actually import).
 *
 * @param entry - One comma-separated member of an export clause.
 * @returns The exported identifier, or `null` when the entry is empty/`default`.
 */
function exportedNameFromClauseEntry(entry) {
  const cleaned = entry.trim().replace(/^type\s+/, '')
  if (cleaned === '') return null
  const asMatch = cleaned.match(/^(.+?)\s+as\s+(.+)$/)
  const name = (asMatch ? asMatch[2] : cleaned).trim()
  if (name === '' || name === 'default') return null
  return name
}

/**
 * Parse every exported symbol from a declaration file's text.
 *
 * Handles `export { A, B as C, type D } [from '...']` clauses (the shape emitted
 * by the library's bundler, including the re-export of the shared type utilities)
 * plus direct `export declare (class|function|const|...) X` and
 * `export (type|interface) X` forms for robustness against future build changes.
 *
 * @param text - Raw `.d.ts` file contents.
 * @returns A de-duplicated set of exported identifiers.
 */
function extractExports(text) {
  const symbols = new Set()

  const clauseRe = /export\s*\{([\s\S]*?)\}\s*(?:from\s*['"][^'"]+['"])?\s*;?/g
  for (const match of text.matchAll(clauseRe)) {
    for (const entry of match[1].split(',')) {
      const name = exportedNameFromClauseEntry(entry)
      if (name) symbols.add(name)
    }
  }

  const declRe =
    /export\s+(?:declare\s+)?(?:abstract\s+)?(?:class|function|const|let|var|enum|interface|type)\s+([A-Za-z_$][\w$]*)/g
  for (const match of text.matchAll(declRe)) {
    symbols.add(match[1])
  }

  return symbols
}

/**
 * Extract every exported symbol from both shipped subpaths.
 *
 * @param entries - The resolved declaration entries.
 * @returns A map of exported symbol to its owning subpath label.
 */
function collectExports(entries) {
  const exportOrigin = new Map()
  for (const { label, filePath } of entries) {
    // Strip comments first so `export` statements inside JSDoc `@example` blocks
    // (e.g. a sample `export class InvoiceService`) never count as real exports.
    for (const symbol of extractExports(stripComments(readFileSync(filePath, 'utf8')))) {
      if (!exportOrigin.has(symbol)) exportOrigin.set(symbol, label)
    }
  }
  return exportOrigin
}

/**
 * Recursively collect corpus file paths under a root directory.
 *
 * @param root - Directory to walk.
 * @param out - Accumulator the matched file paths are pushed into.
 */
function collectCorpusFiles(root, out) {
  if (!existsSync(root)) return
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (corpusSkipDirs.has(entry.name)) continue
      collectCorpusFiles(join(root, entry.name), out)
      continue
    }
    if (!entry.isFile() || entry.name.endsWith('.d.ts')) continue
    const dot = entry.name.lastIndexOf('.')
    if (dot !== -1 && corpusExtensions.has(entry.name.slice(dot))) {
      out.push(join(root, entry.name))
    }
  }
}

/**
 * Remove block and line comments from a source file's text.
 *
 * A symbol named only in prose (JSDoc that references a token the app documents
 * but never wires) is an explanation, not a demonstration; stripping comments
 * keeps the audit honest about what the code actually exercises. A `//` preceded
 * by `:` is left intact so a URL literal such as `http://localhost` in real code
 * is never truncated into a phantom line comment.
 *
 * @param text - Raw source file contents.
 * @returns The text with comments removed.
 */
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
}

/**
 * Remove `import` statements from a source file's text.
 *
 * A symbol only ever named on an import line is a re-statement, not a
 * demonstration; stripping imports enforces that an export counts only when it
 * is actually used. Covers named, default, namespace and `import type` forms
 * (including multi-line braces) and side-effect `import '...'`. `export ... from`
 * re-exports are intentionally left intact.
 *
 * @param text - Raw source file contents.
 * @returns The text with `import` statements removed.
 */
function stripImportStatements(text) {
  return text
    .replace(/import\s+(?:type\s+)?\{[\s\S]*?\}\s*from\s*['"][^'"]+['"];?/g, '')
    .replace(/import\s+(?:type\s+)?[\w*]+(?:\s*,\s*\{[\s\S]*?\})?\s+from\s*['"][^'"]+['"];?/g, '')
    .replace(/import\s+(?:type\s+)?\*\s+as\s+[\w$]+\s+from\s*['"][^'"]+['"];?/g, '')
    .replace(/import\s*['"][^'"]+['"];?/g, '')
}

/**
 * Read and concatenate the `apps/` corpus into one searchable string.
 *
 * Comments then import statements are stripped per file so a symbol counts as
 * demonstrated only when it appears in real, executed or type-checked code.
 *
 * @returns The joined corpus text and the number of files it spans.
 * @throws {Error} When no corpus files are found.
 */
function readCorpusText() {
  const files = []
  collectCorpusFiles(corpusRoot, files)
  if (files.length === 0) {
    throw new Error(`Empty apps/ corpus, searched under:\n  ${corpusRoot}`)
  }
  const text = files
    .map((file) => stripImportStatements(stripComments(readFileSync(file, 'utf8'))))
    .join('\n')
  return { text, fileCount: files.length }
}

/**
 * Read and validate the `.audit-ignore.json` allow-list.
 *
 * @returns A map of ignored symbol to reason. Empty when the file is absent.
 * @throws {Error} When the file is malformed or an entry lacks a symbol/reason.
 */
function loadIgnoreList() {
  if (!existsSync(auditIgnorePath)) return new Map()
  let parsed
  try {
    parsed = JSON.parse(readFileSync(auditIgnorePath, 'utf8'))
  } catch (cause) {
    throw new Error(`.audit-ignore.json is not valid JSON: ${cause.message}`)
  }
  if (parsed === null || typeof parsed !== 'object' || !Array.isArray(parsed.ignore)) {
    throw new Error('.audit-ignore.json must be shaped `{ "ignore": [{ "symbol", "reason" }] }`.')
  }
  const map = new Map()
  for (const entry of parsed.ignore) {
    const symbol = typeof entry?.symbol === 'string' ? entry.symbol.trim() : ''
    const reason = typeof entry?.reason === 'string' ? entry.reason.trim() : ''
    if (symbol === '' || reason === '') {
      throw new Error(
        `.audit-ignore.json entry must have a non-empty "symbol" and "reason": ${JSON.stringify(entry)}`,
      )
    }
    map.set(symbol, reason)
  }
  return map
}

/**
 * Print the audit report to stdout.
 *
 * @param summary - The computed audit result.
 * @param summary.libBase - Resolved library base directory.
 * @param summary.fileCount - Number of corpus files searched.
 * @param summary.total - Total number of exported symbols.
 * @param summary.demonstrated - Symbols found in the corpus.
 * @param summary.ignoredPresent - Ignored `{ symbol, reason }` still exported.
 * @param summary.staleIgnores - Ignored symbols no longer exported.
 * @param summary.undocumented - Exports neither demonstrated nor ignored.
 */
function report({
  libBase,
  fileCount,
  total,
  demonstrated,
  ignoredPresent,
  staleIgnores,
  undocumented,
}) {
  console.log(`-- ${packageName} export-usage audit --`)
  console.log(`Library: ${libBase}`)
  console.log(`Corpus:  ${fileCount} files under apps/`)
  console.log(`DEMONSTRATED: ${demonstrated.length}/${total} exports`)

  if (ignoredPresent.length > 0) {
    console.log(`\nIGNORED (with reason): ${ignoredPresent.length}`)
    for (const { symbol, reason } of [...ignoredPresent].sort((a, b) =>
      a.symbol.localeCompare(b.symbol),
    )) {
      console.log(`  - ${symbol}: ${reason}`)
    }
  }
  if (staleIgnores.length > 0) {
    console.log(`\nSTALE IGNORES (no longer exported, remove from .audit-ignore.json):`)
    for (const symbol of staleIgnores.sort()) console.log(`  - ${symbol}`)
  }
  if (undocumented.length > 0) {
    console.log(`\nUNDOCUMENTED EXPORTS: ${undocumented.length}`)
    for (const { symbol, origin } of [...undocumented].sort((a, b) =>
      a.symbol.localeCompare(b.symbol),
    )) {
      console.log(`  x ${symbol}  (from "${origin}")`)
    }
    console.log(
      '\nEach undocumented export must be demonstrated under apps/ or added to ' +
        '.audit-ignore.json with a reason. Audit FAILED.',
    )
    return
  }
  if (staleIgnores.length > 0) {
    console.log('\nRemove the stale ignore entries above. Audit FAILED.')
    return
  }
  console.log('\nAll exports demonstrated or ignored-with-reason. Audit PASSED.')
}

/**
 * Run the export-usage audit and exit with the appropriate status code.
 *
 * @returns Never: always terminates the process (0 on success, 1 on gaps).
 */
function main() {
  const libBase = resolveLibBase()
  const exportOrigin = collectExports(resolveDeclarationEntries(libBase))
  const { text: corpusText, fileCount } = readCorpusText()
  const ignoreList = loadIgnoreList()

  const demonstrated = []
  const undocumented = []
  for (const [symbol, origin] of exportOrigin) {
    if (ignoreList.has(symbol)) continue
    if (new RegExp(`\\b${escapeRegExp(symbol)}\\b`).test(corpusText)) demonstrated.push(symbol)
    else undocumented.push({ symbol, origin })
  }

  const ignoreSymbols = [...ignoreList.keys()]
  const staleIgnores = ignoreSymbols.filter((symbol) => !exportOrigin.has(symbol))
  report({
    libBase,
    fileCount,
    total: exportOrigin.size,
    demonstrated,
    ignoredPresent: ignoreSymbols
      .filter((symbol) => exportOrigin.has(symbol))
      .map((symbol) => ({ symbol, reason: ignoreList.get(symbol) })),
    staleIgnores,
    undocumented,
  })
  process.exit(undocumented.length > 0 || staleIgnores.length > 0 ? 1 : 0)
}

main()

/**
 * True when a value names a declaration file rather than a runtime entry.
 *
 * @param {unknown} value A candidate export target.
 * @returns {boolean} Whether the value is a `.d.ts` / `.d.cts` / `.d.mts` path.
 */
function isDeclarationPath(value) {
  return typeof value === 'string' && /\.d\.[cm]?ts$/.test(value)
}

/**
 * Resolve the declaration target of one `exports` entry.
 *
 * An entry may be a bare string, a flat object carrying `types`, or a
 * conditional object where `types` sits under `import` / `require`. TypeScript
 * resolves through the conditions, so reading only the top level reports the
 * library as unbuilt the moment it ships dual ESM/CJS. That is what this audit
 * did: every subpath failed with "Reinstall or rebuild the library" while the
 * declaration files were present all along.
 *
 * Only declaration paths are accepted, at any depth. A bare `./dist/index.mjs`
 * is a runtime entry, and taking it as the declaration would have this script
 * parsing JavaScript in place of the types it exists to audit.
 *
 * @param {unknown} entry The value of one subpath in the exports map.
 * @returns {string | undefined} The declaration path, when one resolves.
 */
function resolveTypesTarget(entry) {
  if (isDeclarationPath(entry)) return entry
  if (entry === null || typeof entry !== 'object') return undefined
  if (isDeclarationPath(entry.types)) return entry.types
  // Order mirrors what a consumer hits first; `default` last so a more specific
  // condition wins. Nested values recurse, so a declaration written as a plain
  // string under a condition resolves the same as one written as `types`.
  for (const condition of ['import', 'require', 'node', 'default']) {
    const resolved = resolveTypesTarget(entry[condition])
    if (resolved !== undefined) return resolved
  }
  return undefined
}
