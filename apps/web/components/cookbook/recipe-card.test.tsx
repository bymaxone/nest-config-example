/**
 * @fileoverview Unit tests for the `RecipeCard` component.
 *
 * Verifies the title, description, and file-path caption render, that the
 * code block reproduces the recipe's source text, and that a keyword token
 * is rendered with its highlight styling.
 *
 * @module components/cookbook/recipe-card.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { RecipeCard } from './recipe-card.js'
import type { CookbookRecipe } from '@/lib/api-client'

const RECIPE: CookbookRecipe = {
  id: 'create-test-config',
  title: 'Build a service test with createTestConfig overrides',
  description: 'Synthesizes a validated, frozen configuration from the real schema.',
  filePath: 'apps/api/src/access/access.service.spec.ts',
  // A representative sample, not the real recipe's full text: this fixture only
  // exercises the token-highlighting and reconstruction behavior under test.
  code: "import { createTestConfig } from './testing.js'",
}

describe('RecipeCard rendering', () => {
  it('renders the title, description, and file-path caption', () => {
    // Scenario: a standard recipe.
    // Protects: the title/description/filePath text rendering.
    render(<RecipeCard recipe={RECIPE} />)

    expect(screen.getByText(RECIPE.title)).toBeInTheDocument()
    expect(screen.getByText(RECIPE.description)).toBeInTheDocument()
    expect(screen.getByText(RECIPE.filePath)).toBeInTheDocument()
  })

  it('reproduces the recipe code exactly in the code block', () => {
    // Scenario: the code block's concatenated tokens.
    // Protects: highlightCode's lossless reconstruction, rendered without loss.
    const { container } = render(<RecipeCard recipe={RECIPE} />)
    expect(container.querySelector('pre')?.textContent).toBe(RECIPE.code)
  })

  it('renders a keyword token with the keyword highlight class', () => {
    // Scenario: the recipe's code contains the `import` keyword.
    // Protects: the TOKEN_CLASS keyword branch reaching the DOM.
    render(<RecipeCard recipe={RECIPE} />)

    expect(screen.getByText('import')).toHaveClass('text-[#7aa2ff]')
  })
})
