/**
 * @fileoverview Unit tests for the `OverviewPage` component.
 *
 * Verifies the four live queries render their sections when ready, surface each
 * section's error message on failure, and show the loading placeholder while
 * pending. `useQuery` is mocked and keyed by query key so each of the four
 * queries returns its own state.
 *
 * @module components/config/overview-page.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const useQueryMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-query', () => ({
  useQuery: useQueryMock,
}))

import { OverviewPage } from './overview-page.js'

interface QueryState {
  readonly data: unknown
  readonly isError: boolean
}

/** Drive `useQuery` to return a distinct state per query key. */
function keyStates(states: Readonly<Record<string, QueryState>>): void {
  useQueryMock.mockImplementation((options: { queryKey: readonly string[] }) => {
    return states[options.queryKey.join('.')] ?? { data: undefined, isError: false }
  })
}

const READY_STATES: Record<string, QueryState> = {
  health: { data: { status: 'up' }, isError: false },
  'config.meta': {
    data: { validationDurationMs: 1, namespaces: ['server'], leafCount: 1, strict: false },
    isError: false,
  },
  'config.tree': { data: { server: { port: 3001 } }, isError: false },
  'config.mapping': {
    data: [
      {
        path: 'server.port',
        variable: 'SERVER_PORT',
        type: 'number',
        hasDefault: true,
        overridden: false,
      },
    ],
    isError: false,
  },
}

describe('OverviewPage', () => {
  it('renders the tree and environment sections when every query is ready', () => {
    // Scenario: all four queries resolved with data.
    // Protects: the isReady branches, the health status passthrough, and the child sections.
    keyStates(READY_STATES)
    render(<OverviewPage />)

    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument()
    expect(screen.getByText('server')).toBeInTheDocument()
    expect(screen.getByText('SERVER_PORT')).toBeInTheDocument()
  })

  it('surfaces each section error message when the queries fail', () => {
    // Scenario: every query errored with no data.
    // Protects: the isError branches, the health "down" status, and the error copy.
    const errored: Record<string, QueryState> = {
      health: { data: undefined, isError: true },
      'config.meta': { data: undefined, isError: true },
      'config.tree': { data: undefined, isError: true },
      'config.mapping': { data: undefined, isError: true },
    }
    keyStates(errored)
    render(<OverviewPage />)

    expect(screen.getByText('Unable to load the configuration tree.')).toBeInTheDocument()
    expect(screen.getByText('Unable to load the mapping table.')).toBeInTheDocument()
  })

  it('shows the loading placeholder while the queries are pending', () => {
    // Scenario: no query has resolved yet (no data, no error).
    // Protects: the loading branch of the loadable sections.
    keyStates({})
    render(<OverviewPage />)

    expect(screen.getAllByText('Loading…')).toHaveLength(2)
  })
})
