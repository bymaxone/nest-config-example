/**
 * @fileoverview Unit tests for the `DetailList` component.
 *
 * Verifies every supplied pair renders as a term/value row, including a
 * non-text React node value, since the composition cards pass badges through.
 *
 * @module components/composition/detail-list.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { DetailList } from './detail-list.js'

describe('DetailList rendering', () => {
  it('renders every pair as a term and its value', () => {
    // Scenario: two plain term/value pairs.
    // Protects: the full row map, not a truncated subset.
    render(
      <DetailList
        rows={[
          { term: 'url', value: 'redis://localhost:6379' },
          { term: 'ttlSeconds', value: 900 },
        ]}
      />,
    )

    expect(screen.getByText('url')).toBeInTheDocument()
    expect(screen.getByText('redis://localhost:6379')).toBeInTheDocument()
    expect(screen.getByText('ttlSeconds')).toBeInTheDocument()
    expect(screen.getByText('900')).toBeInTheDocument()
  })

  it('renders a React node value rather than stringifying it', () => {
    // Scenario: a value supplied as an element, as the cards do for badges.
    // Protects: the ReactNode value contract the composition cards rely on.
    render(<DetailList rows={[{ term: 'sameReference', value: <em>true</em> }]} />)

    expect(screen.getByText('true').tagName).toBe('EM')
  })

  it('renders nothing but the list container for an empty row set', () => {
    // Scenario: no rows supplied.
    // Protects: the empty case stays inert instead of throwing.
    const { container } = render(<DetailList rows={[]} />)

    expect(container.querySelectorAll('dt')).toHaveLength(0)
  })
})
