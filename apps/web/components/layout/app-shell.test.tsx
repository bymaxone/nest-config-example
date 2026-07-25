/**
 * @fileoverview Unit tests for the `AppShell` component.
 *
 * Verifies it renders page content and drives the mobile sidebar's open/closed
 * state through the topbar's menu button, the backdrop overlay, and the
 * sidebar's nav-click handler. The topbar and sidebar are stubbed so only the
 * shell's own state wiring is under test.
 *
 * @module components/layout/app-shell.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

vi.mock('@/components/layout/topbar', () => ({
  Topbar: ({ onMenuOpen }: { onMenuOpen: () => void }) => (
    <button onClick={onMenuOpen}>open-menu</button>
  ),
}))
vi.mock('@/components/layout/sidebar', () => ({
  Sidebar: ({ isOpen, onNavClick }: { isOpen: boolean; onNavClick: () => void }) => (
    <button data-open={String(isOpen)} onClick={onNavClick}>
      sidebar
    </button>
  ),
}))

import { AppShell } from './app-shell.js'

/** The dismiss overlay, queried by its accessible name so the decorative
 * ambient-glow layers behind the shell are never matched instead. */
function overlay(): Element | null {
  return screen.queryByRole('button', { name: 'Close navigation menu' })
}

describe('AppShell', () => {
  it('renders page content in the main column', () => {
    // Scenario: children are passed into the shell.
    // Protects: the main content slot.
    render(
      <AppShell>
        <p>page content</p>
      </AppShell>,
    )

    expect(screen.getByText('page content')).toBeInTheDocument()
  })

  it('opens the sidebar from the topbar menu and closes it via the backdrop', () => {
    // Scenario: a mobile user opens then dismisses the sidebar with the overlay.
    // Protects: the sidebarOpen state, the overlay render branch, and its close click.
    render(
      <AppShell>
        <p>page content</p>
      </AppShell>,
    )
    const sidebar = screen.getByText('sidebar')
    expect(sidebar).toHaveAttribute('data-open', 'false')
    expect(overlay()).toBeNull()

    fireEvent.click(screen.getByText('open-menu'))
    expect(sidebar).toHaveAttribute('data-open', 'true')
    const shown = overlay()
    expect(shown).not.toBeNull()

    fireEvent.click(shown as Element)
    expect(sidebar).toHaveAttribute('data-open', 'false')
    expect(overlay()).toBeNull()
  })

  it('closes the sidebar when a nav link is clicked', () => {
    // Scenario: the user opens the sidebar and then follows a nav link.
    // Protects: the sidebar onNavClick close wiring.
    render(
      <AppShell>
        <p>page content</p>
      </AppShell>,
    )
    const sidebar = screen.getByText('sidebar')

    fireEvent.click(screen.getByText('open-menu'))
    expect(sidebar).toHaveAttribute('data-open', 'true')

    fireEvent.click(sidebar)
    expect(sidebar).toHaveAttribute('data-open', 'false')
  })
})
