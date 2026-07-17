/**
 * @fileoverview Unit tests for the `MaskingNote` component.
 *
 * Verifies the honest-boundary callout renders its policy text and names the
 * app's own `mask.ts`, so readers do not attribute display masking to the
 * library.
 *
 * @module components/config/masking-note.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { MaskingNote } from './masking-note.js'

describe('MaskingNote', () => {
  it('renders the masking-policy callout naming the app mask module', () => {
    // Scenario: the callout is rendered on the Overview page.
    // Protects: the static note content and its mask.ts reference.
    render(<MaskingNote />)

    expect(screen.getByText(/Masking is application policy/i)).toBeInTheDocument()
    expect(screen.getByText('mask.ts')).toBeInTheDocument()
  })
})
