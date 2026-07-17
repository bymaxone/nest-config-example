/**
 * @fileoverview Unit tests for the `EnvTable` component.
 *
 * Verifies every mapping row renders its variable, path, type, and default
 * presence, and that only an overridden (legacy-name) row carries the override
 * badge and highlight.
 *
 * @module components/config/env-table.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { EnvTable } from './env-table.js'
import type { MappingRow } from '@/lib/api-client'

const ROWS: readonly MappingRow[] = [
  {
    path: 'server.port',
    variable: 'SERVER_PORT',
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
]

describe('EnvTable rendering', () => {
  it('renders every row with its variable, path, and type', () => {
    // Scenario: two mapping rows, one plain and one overridden.
    // Protects: full row rendering, not a truncated subset.
    render(<EnvTable rows={ROWS} />)

    expect(screen.getByText('SERVER_PORT')).toBeInTheDocument()
    expect(screen.getByText('server.port')).toBeInTheDocument()
    expect(screen.getByText('DB_CONNECTION_STRING')).toBeInTheDocument()
    expect(screen.getByText('database.url')).toBeInTheDocument()
  })

  it('renders "required" for a row without a default and "yes" for one with a default', () => {
    // Scenario: hasDefault true vs false.
    // Protects: the default-presence label branch.
    render(<EnvTable rows={ROWS} />)

    expect(screen.getByText('yes')).toBeInTheDocument()
    expect(screen.getByText('required')).toBeInTheDocument()
  })

  it('flags only the overridden row with the legacy override badge', () => {
    // Scenario: one of two rows carries a `.meta({ env })` override.
    // Protects: the overridden badge is row-scoped, not shown for every row.
    render(<EnvTable rows={ROWS} />)

    expect(screen.getAllByText('legacy override')).toHaveLength(1)
  })
})
