/**
 * @fileoverview Unit tests for the `PathPicker` component.
 *
 * Verifies it renders one option per mapping row and reports the newly selected
 * path through `onChange`.
 *
 * @module components/access/path-picker.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

import { PathPicker } from './path-picker.js'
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
    path: 'auth.jwtSecret',
    variable: 'AUTH_JWT_SECRET',
    type: 'string',
    hasDefault: false,
    optional: false,
    overridden: false,
  },
]

describe('PathPicker', () => {
  it('renders one option per mapping row', () => {
    // Scenario: the picker is fed the whitelist of mapping rows.
    // Protects: the rows.map option rendering.
    render(<PathPicker rows={ROWS} value="server.port" onChange={vi.fn()} />)

    expect(screen.getByRole('option', { name: 'server.port' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'auth.jwtSecret' })).toBeInTheDocument()
  })

  it('reports the newly selected path through onChange', () => {
    // Scenario: the user selects a different path.
    // Protects: the onChange wiring reading event.target.value.
    const onChange = vi.fn()
    render(<PathPicker rows={ROWS} value="server.port" onChange={onChange} />)

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'auth.jwtSecret' } })

    expect(onChange).toHaveBeenCalledWith('auth.jwtSecret')
  })
})
