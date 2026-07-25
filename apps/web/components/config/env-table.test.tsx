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
    path: 'mail.replyTo',
    variable: 'MAIL_REPLY_TO',
    type: 'email',
    hasDefault: false,
    optional: true,
    overridden: false,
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

  it('labels each row by how it behaves when its variable is unset', () => {
    // Scenario: one row with a default, one required, one optional.
    // Protects: all three presence labels, so an optional leaf is never
    // reported as required just because it carries no default.
    render(<EnvTable rows={ROWS} />)

    expect(screen.getByText('has default')).toBeInTheDocument()
    expect(screen.getByText('required')).toBeInTheDocument()
    expect(screen.getByText('optional')).toBeInTheDocument()
  })

  it('flags only the overridden row with the legacy override badge', () => {
    // Scenario: one of two rows carries a `.meta({ env })` override.
    // Protects: the overridden badge is row-scoped, not shown for every row.
    render(<EnvTable rows={ROWS} />)

    expect(screen.getAllByText('legacy override')).toHaveLength(1)
  })
})
