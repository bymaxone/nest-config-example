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
    optional: false,
    overridden: false,
  },
  {
    path: 'database.url',
    variable: 'DB_CONNECTION_STRING',
    type: 'url',
    hasDefault: false,
    optional: false,
    overridden: true,
  },
  {
    path: 'auth.jwtSecret',
    variable: 'ZZZ_SECRET',
    type: 'string',
    hasDefault: false,
    optional: false,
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

  it('flips the direction when the active column is clicked again', () => {
    // Scenario: the user clicks the already-active path column a second time.
    // Protects: the descending branch of the sort and the direction toggle, so
    // the chevron the header shows matches the order actually applied.
    render(<MappingTable rows={ROWS} />)
    const pathHeader = screen.getByRole('button', { name: /path/i })

    fireEvent.click(pathHeader)
    expect(bodyPaths()).toEqual(['server.port', 'database.url', 'auth.jwtSecret'])

    fireEvent.click(pathHeader)
    expect(bodyPaths()).toEqual(['auth.jwtSecret', 'database.url', 'server.port'])
  })

  it('marks the sorted column with its direction for assistive technology', () => {
    // Scenario: the default ascending sort, then a flip to descending.
    // Protects: aria-sort tracking the real direction rather than a fixed value.
    render(<MappingTable rows={ROWS} />)
    const pathColumn = (): HTMLElement => screen.getByRole('columnheader', { name: /path/i })

    expect(pathColumn()).toHaveAttribute('aria-sort', 'ascending')
    expect(screen.getByRole('columnheader', { name: /variable/i })).toHaveAttribute(
      'aria-sort',
      'none',
    )

    fireEvent.click(screen.getByRole('button', { name: /path/i }))
    expect(pathColumn()).toHaveAttribute('aria-sort', 'descending')
  })

  it('resets to ascending when the sort moves to a different column', () => {
    // Scenario: the user flips path to descending, then sorts by variable.
    // Protects: the new-column branch resetting direction rather than carrying
    // the previous column's descending state over.
    render(<MappingTable rows={ROWS} />)

    fireEvent.click(screen.getByRole('button', { name: /path/i }))
    fireEvent.click(screen.getByRole('button', { name: /variable/i }))

    expect(screen.getByRole('columnheader', { name: /variable/i })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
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
        optional: false,
        overridden: false,
      },
    ]
    render(<MappingTable rows={rows} />)

    expect(screen.getByRole('button', { name: 'toplevel' })).toBeInTheDocument()
  })
})
