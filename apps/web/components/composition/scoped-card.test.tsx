/**
 * @fileoverview Unit tests for the `ScopedCard` component.
 *
 * Verifies the module-scoped registration's own leaves render, and that the
 * loading and error states are distinct.
 *
 * @module components/composition/scoped-card.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { ScopedCard } from './scoped-card.js'

describe('ScopedCard rendering', () => {
  it('renders the scoped registration leaves under their own paths', () => {
    // Scenario: a resolved scoped view.
    // Protects: both leaves render under the scoped schema's own path names,
    // which is what distinguishes this registration from the global one.
    render(<ScopedCard view={{ label: 'scoped-demo', ttlSeconds: 60 }} isError={false} />)

    expect(screen.getByText('scopedDemo.label')).toBeInTheDocument()
    expect(screen.getByText('scoped-demo')).toBeInTheDocument()
    expect(screen.getByText('scopedDemo.ttlSeconds')).toBeInTheDocument()
    expect(screen.getByText('60')).toBeInTheDocument()
  })

  it('renders no detail rows while the query is loading', () => {
    // Scenario: the query has not resolved and has not failed.
    // Protects: the undefined-view branch stays free of both content and error text.
    render(<ScopedCard view={undefined} isError={false} />)

    expect(screen.queryByText('scopedDemo.label')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Unable to load the scoped registration view.'),
    ).not.toBeInTheDocument()
  })

  it('renders the error message when the query fails', () => {
    // Scenario: the query failed.
    // Protects: the error branch.
    render(<ScopedCard view={undefined} isError />)

    expect(screen.getByText('Unable to load the scoped registration view.')).toBeInTheDocument()
  })
})
