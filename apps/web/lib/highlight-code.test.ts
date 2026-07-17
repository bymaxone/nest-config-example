/**
 * @fileoverview Unit tests for `highlightCode`.
 *
 * Verifies keyword, string, and comment classification, that unmatched text
 * stays plain, and the lossless-reconstruction invariant (every token's text
 * concatenated reproduces the original source exactly).
 *
 * @module lib/highlight-code.test
 */

import { describe, it, expect } from 'vitest'

import { highlightCode } from './highlight-code.js'

/** Concatenate every token's text, for the lossless-reconstruction assertion. */
function reconstruct(code: string): string {
  return highlightCode(code)
    .map((token) => token.text)
    .join('')
}

describe('highlightCode', () => {
  it('classifies a recognized keyword', () => {
    // Scenario: source containing the `const` keyword.
    // Protects: the KEYWORDS set lookup branch.
    const tokens = highlightCode('const x = 1')
    expect(tokens.some((token) => token.kind === 'keyword' && token.text === 'const')).toBe(true)
  })

  it('classifies a single-quoted string as a whole token', () => {
    // Scenario: a single-quoted string literal.
    // Protects: the string-quote branch of the combined pattern.
    const tokens = highlightCode("const s = 'hello world'")
    expect(tokens).toContainEqual({ kind: 'string', text: "'hello world'" })
  })

  it('classifies a double-quoted string as a whole token', () => {
    // Scenario: a double-quoted string literal.
    // Protects: the double-quote arm of the string-classification guard.
    const tokens = highlightCode('const s = "hello"')
    expect(tokens).toContainEqual({ kind: 'string', text: '"hello"' })
  })

  it('classifies a backtick-quoted string as a whole token', () => {
    // Scenario: a template-literal string with backticks.
    // Protects: the backtick arm of the string-classification guard.
    const tokens = highlightCode('const s = `hello`')
    expect(tokens).toContainEqual({ kind: 'string', text: '`hello`' })
  })

  it('emits no trailing plain token when the source ends exactly on a match', () => {
    // Scenario: source whose final match reaches the end of the string, so the
    // cursor equals the length with nothing left over.
    // Protects: the tail-plain guard against emitting an empty trailing token.
    expect(highlightCode('const')).toEqual([{ kind: 'keyword', text: 'const' }])
  })

  it('classifies a line comment to end of line', () => {
    // Scenario: a `//` comment.
    // Protects: the line-comment branch.
    const tokens = highlightCode('// a note\nconst x = 1')
    expect(tokens[0]).toEqual({ kind: 'comment', text: '// a note' })
  })

  it('classifies a block comment spanning multiple lines', () => {
    // Scenario: a `/* ... */` comment with an embedded newline.
    // Protects: the block-comment branch and its non-greedy match.
    const tokens = highlightCode('/**\n * doc\n */\nconst x = 1')
    expect(tokens[0]).toEqual({ kind: 'comment', text: '/**\n * doc\n */' })
  })

  it('classifies an unrecognized identifier as plain', () => {
    // Scenario: an identifier that is not in the keyword set.
    // Protects: the classify fallback for a non-keyword word.
    const tokens = highlightCode('myVariable')
    expect(tokens).toContainEqual({ kind: 'plain', text: 'myVariable' })
  })

  it('preserves whitespace and punctuation between matches as plain text', () => {
    // Scenario: non-word, non-string, non-comment characters between two
    // identifier matches, and trailing punctuation after the last match.
    // Protects: the gap-filling plain-text branch, both mid-string and at the end.
    const tokens = highlightCode('const x = 1;')
    expect(tokens.some((token) => token.kind === 'plain' && token.text === ' ')).toBe(true)
    expect(tokens.some((token) => token.kind === 'plain' && token.text === ' = 1;')).toBe(true)
  })

  it('reconstructs the exact original source from concatenated tokens', () => {
    // Scenario: a small, representative snippet mixing every token kind.
    // Protects: the lossless-reconstruction invariant the renderer depends on.
    const code = "// note\nexport const s = 'value' // trailing\n"
    expect(reconstruct(code)).toBe(code)
  })

  it('returns a single plain token for text with no matches', () => {
    // Scenario: source with no keywords, strings, comments, or identifiers.
    // Protects: the cursor-never-advances path collapsing to one plain span.
    const tokens = highlightCode('123 + 456')
    expect(tokens).toEqual([{ kind: 'plain', text: '123 + 456' }])
  })
})
