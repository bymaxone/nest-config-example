/**
 * @fileoverview Unit tests for the `Topbar` component.
 *
 * Verifies the brand wordmark, the embedded API status chip, and the mobile
 * hamburger's `onMenuOpen` wiring. The status chip is stubbed so the topbar is
 * exercised in isolation from its live query.
 *
 * @module components/layout/topbar.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

vi.mock('@/components/layout/api-status-chip', () => ({
  ApiStatusChip: () => <div>status-chip</div>,
}))

import { Topbar } from './topbar.js'

describe('Topbar', () => {
  it('renders the brand wordmark and the API status chip', () => {
    // Scenario: the topbar is rendered in the shell.
    // Protects: the static brand mark and the embedded status chip.
    render(<Topbar onMenuOpen={vi.fn()} />)

    expect(screen.getByText('nest-config-example')).toBeInTheDocument()
    expect(screen.getByText('status-chip')).toBeInTheDocument()
  })

  it('calls onMenuOpen when the hamburger button is pressed', () => {
    // Scenario: the mobile user opens the sidebar.
    // Protects: the hamburger onClick wiring.
    const onMenuOpen = vi.fn()
    render(<Topbar onMenuOpen={onMenuOpen} />)

    fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }))

    expect(onMenuOpen).toHaveBeenCalledTimes(1)
  })
})
