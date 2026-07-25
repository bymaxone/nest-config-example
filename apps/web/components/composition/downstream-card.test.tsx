/**
 * @fileoverview Unit tests for the `DownstreamCard` component.
 *
 * Verifies the sibling library's options and the `BYMAX_CONFIG` token summary
 * render, that the reference-identity flag drives its badge both ways, and that
 * the loading and error states are distinct.
 *
 * @module components/composition/downstream-card.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { DownstreamCard } from './downstream-card.js'
import type { DownstreamOptionsView } from '@/lib/api-client'

const VIEW: DownstreamOptionsView = {
  fakeLib: { url: 'redis://localhost:6379', namespace: 'nest-config-example', ttlSeconds: 900 },
  rawConfigToken: { namespaceCount: 8, sameReferenceAsConfigService: true },
}

describe('DownstreamCard rendering', () => {
  it('renders the sibling library options and the token summary', () => {
    // Scenario: a resolved composition view.
    // Protects: both sections render, not just the first.
    render(<DownstreamCard view={VIEW} isError={false} />)

    expect(screen.getByText('redis://localhost:6379')).toBeInTheDocument()
    expect(screen.getByText('nest-config-example')).toBeInTheDocument()
    expect(screen.getByText('900')).toBeInTheDocument()
    expect(screen.getByText('8')).toBeInTheDocument()
    expect(screen.getByText('true')).toBeInTheDocument()
  })

  it('reports a broken reference identity as false', () => {
    // Scenario: the token-injected root is no longer the getAll() reference.
    // Protects: the badge's false branch, the regression this card exists to catch.
    render(
      <DownstreamCard
        view={{
          ...VIEW,
          rawConfigToken: { ...VIEW.rawConfigToken, sameReferenceAsConfigService: false },
        }}
        isError={false}
      />,
    )

    expect(screen.getByText('false')).toBeInTheDocument()
  })

  it('renders no detail rows while the query is loading', () => {
    // Scenario: the query has not resolved and has not failed.
    // Protects: the undefined-view branch stays free of both content and error text.
    render(<DownstreamCard view={undefined} isError={false} />)

    expect(screen.queryByText('Sibling library options')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Unable to load the downstream composition view.'),
    ).not.toBeInTheDocument()
  })

  it('renders the error message when the query fails', () => {
    // Scenario: the query failed.
    // Protects: the error branch.
    render(<DownstreamCard view={undefined} isError />)

    expect(screen.getByText('Unable to load the downstream composition view.')).toBeInTheDocument()
  })
})
