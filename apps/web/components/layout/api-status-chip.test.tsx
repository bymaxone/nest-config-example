/**
 * @fileoverview Unit tests for the `ApiStatusChip` component.
 *
 * Verifies the three connectivity states it renders: checking (pending),
 * online (a successful health report), and offline (a query error).
 * `@tanstack/react-query`'s `useQuery` is mocked directly so each state can be
 * driven without a live query client or network.
 *
 * @module components/layout/api-status-chip.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const useQueryMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-query', () => ({
  useQuery: useQueryMock,
}))

import { ApiStatusChip } from './api-status-chip.js'

describe('ApiStatusChip rendering', () => {
  it('renders the checking state while the query is pending', () => {
    // Scenario: the first health poll has not resolved yet.
    // Protects: the isPending branch and its label.
    useQueryMock.mockReturnValue({ data: undefined, isError: false, isPending: true })
    render(<ApiStatusChip />)

    expect(screen.getByText('checking API')).toBeInTheDocument()
  })

  it('renders the online state with a successful health report', () => {
    // Scenario: the API responded with an up status.
    // Protects: the isError=false, isPending=false branch and the served-count title.
    useQueryMock.mockReturnValue({
      data: { status: 'up', uptimeSeconds: 10, validationDurationMs: 1.2, servedRequests: 3 },
      isError: false,
      isPending: false,
    })
    render(<ApiStatusChip />)

    expect(screen.getByText('API online')).toBeInTheDocument()
    expect(screen.getByTitle('served 3 requests')).toBeInTheDocument()
  })

  it('renders the offline state when the query errors', () => {
    // Scenario: the health poll failed (API unreachable).
    // Protects: the isError branch.
    useQueryMock.mockReturnValue({ data: undefined, isError: true, isPending: false })
    render(<ApiStatusChip />)

    expect(screen.getByText('API offline')).toBeInTheDocument()
  })
})
