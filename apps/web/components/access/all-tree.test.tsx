/**
 * @fileoverview Unit tests for the `AllTree` component.
 *
 * Verifies the loading placeholder, the error placeholder, and the annotated
 * tree once the `GET /access/all` query resolves. `useQuery` is mocked directly.
 *
 * @module components/access/all-tree.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const useQueryMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-query', () => ({
  useQuery: useQueryMock,
}))

import { AllTree } from './all-tree.js'

describe('AllTree', () => {
  it('renders a loading placeholder before the tree arrives', () => {
    // Scenario: the query is still pending (no data, no error).
    // Protects: the loading branch of the undefined-data placeholder.
    useQueryMock.mockReturnValue({ data: undefined, isError: false })
    render(<AllTree />)

    expect(screen.getByText('Loading…')).toBeInTheDocument()
  })

  it('renders an error placeholder when the query fails', () => {
    // Scenario: the query errored with no data.
    // Protects: the isError branch of the placeholder.
    useQueryMock.mockReturnValue({ data: undefined, isError: true })
    render(<AllTree />)

    expect(screen.getByText('Unable to load the annotated tree.')).toBeInTheDocument()
  })

  it('renders the annotated tree once the query resolves', () => {
    // Scenario: the query resolved with a one-namespace annotated tree.
    // Protects: the data branch delegating to ConfigTree.
    useQueryMock.mockReturnValue({
      data: { server: { port: { value: 3001, runtimeType: 'number' } } },
      isError: false,
    })
    render(<AllTree />)

    expect(screen.getByText('server')).toBeInTheDocument()
  })
})
