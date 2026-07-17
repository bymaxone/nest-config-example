/**
 * @fileoverview Unit tests for the `MappingTable` component.
 *
 * Verifies the rendered rows, the legacy-override badge, the namespace filter
 * (including the "all" reset), the column sort toggle, and the namespace
 * derivation for a dotless path.
 *
 * @module components/mapping/mapping-table.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'

import { MappingTable } from './mapping-table.js'
import type { MappingRow } from '@/lib/api-client'

const ROWS: readonly MappingRow[] = [
  {
    path: 'server.port',
    variable: 'AAA_PORT',
    type: 'number',
    hasDefault: true,
    overridden: false,
  },
  {
    path: 'database.url',
    variable: 'DB_CONNECTION_STRING',
    type: 'url',
    hasDefault: false,
    overridden: true,
  },
  {
    path: 'auth.jwtSecret',
    variable: 'ZZZ_SECRET',
    type: 'string',
    hasDefault: false,
    overridden: false,
  },
]

/** The data cells of the body rows, top to bottom, as their first-column path text. */
function bodyPaths(): string[] {
  const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
  return rows.map((row) => within(row).getAllByRole('cell')[0]?.textContent ?? '')
}

describe('MappingTable', () => {
  it('renders one row per mapping entry with the legacy-override badge', () => {
    // Scenario: the full mapping rows are rendered unfiltered.
    // Protects: the row rendering and the overridden badge branch.
    render(<MappingTable rows={ROWS} />)

    expect(screen.getByText('DB_CONNECTION_STRING')).toBeInTheDocument()
    expect(screen.getByText('legacy override')).toBeInTheDocument()
    expect(bodyPaths()).toHaveLength(3)
  })

  it('filters rows to a chosen namespace and back with the all chip', () => {
    // Scenario: the user filters by the database namespace, then resets to all.
    // Protects: the namespace filter branches and the all-reset path.
    render(<MappingTable rows={ROWS} />)

    fireEvent.click(screen.getByRole('button', { name: 'database' }))
    expect(bodyPaths()).toEqual(['database.url'])

    fireEvent.click(screen.getByRole('button', { name: 'all' }))
    expect(bodyPaths()).toHaveLength(3)
  })

  it('re-sorts the rows when a sortable column header is clicked', () => {
    // Scenario: the user sorts by variable instead of the default path.
    // Protects: the sort-key state and the active/inactive chevron branches.
    render(<MappingTable rows={ROWS} />)
    expect(bodyPaths()).toEqual(['auth.jwtSecret', 'database.url', 'server.port'])

    fireEvent.click(screen.getByRole('button', { name: /variable/i }))
    // Sorted by variable AAA_PORT, DB_CONNECTION_STRING, ZZZ_SECRET, whose paths
    // are server.port, database.url, auth.jwtSecret, a different order than by path.
    expect(bodyPaths()).toEqual(['server.port', 'database.url', 'auth.jwtSecret'])
  })

  it('derives a namespace chip from a dotless path', () => {
    // Scenario: a hypothetical top-level path with no dot.
    // Protects: the no-dot branch of the namespace derivation.
    const rows: readonly MappingRow[] = [
      {
        path: 'toplevel',
        variable: 'TOPLEVEL',
        type: 'string',
        hasDefault: false,
        overridden: false,
      },
    ]
    render(<MappingTable rows={rows} />)

    expect(screen.getByRole('button', { name: 'toplevel' })).toBeInTheDocument()
  })
})
