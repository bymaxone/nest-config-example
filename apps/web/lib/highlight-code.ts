/**
 * @fileoverview A small, dependency-free TypeScript-ish tokenizer for the
 * cookbook code blocks. It classifies text into comments, strings, keywords,
 * and plain text so `RecipeCard` can color them; it never re-formats or
 * reflows the source, only tags spans of the exact original text.
 * @layer lib
 */

/** The token kinds this tokenizer distinguishes. */
export type TokenKind = 'comment' | 'string' | 'keyword' | 'plain'

/** One classified span of the original source text. */
export interface CodeToken {
  readonly kind: TokenKind
  readonly text: string
}

/** Keywords highlighted in the cookbook's TypeScript/Jest recipes. */
const KEYWORDS = new Set([
  'import',
  'export',
  'from',
  'const',
  'let',
  'var',
  'function',
  'class',
  'interface',
  'type',
  'return',
  'await',
  'async',
  'new',
  'readonly',
  'public',
  'private',
  'protected',
  'extends',
  'implements',
  'if',
  'else',
  'for',
  'while',
  'throw',
  'try',
  'catch',
  'void',
  'as',
  'typeof',
  'instanceof',
  'describe',
  'it',
  'expect',
])

/**
 * A single combined pattern matching, in priority order: a line comment, a
 * block comment, a single/double/backtick-quoted string (with `\`-escapes),
 * or a bare identifier word. Anything not matched falls through as plain text.
 */
const TOKEN_PATTERN =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|[A-Za-z_$][A-Za-z0-9_$]*/g

/** Classify one regex match into its token kind. */
function classify(match: string): TokenKind {
  if (match.startsWith('//') || match.startsWith('/*')) return 'comment'
  const quote = match[0]
  if (quote === "'" || quote === '"' || quote === '`') return 'string'
  if (KEYWORDS.has(match)) return 'keyword'
  return 'plain'
}

/**
 * Tokenize source code into classified spans for syntax coloring.
 *
 * @param code - The exact source text to tokenize; never mutated or reflowed.
 * @returns The token sequence; concatenating every token's `text` reproduces
 * `code` exactly.
 */
export function highlightCode(code: string): readonly CodeToken[] {
  const tokens: CodeToken[] = []
  let cursor = 0

  for (const match of code.matchAll(TOKEN_PATTERN)) {
    const index = match.index
    if (index > cursor) tokens.push({ kind: 'plain', text: code.slice(cursor, index) })
    tokens.push({ kind: classify(match[0]), text: match[0] })
    cursor = index + match[0].length
  }
  if (cursor < code.length) tokens.push({ kind: 'plain', text: code.slice(cursor) })

  return tokens
}
