/**
 * @fileoverview Unit tests for the `Sidebar` layout component.
 *
 * Verifies the grouped nav renders every page link and marks the item
 * matching the current pathname as active, both for the exact-match Overview
 * link and for a prefix-matched nested route.
 *
 * `next/navigation` is mocked so `usePathname` is controlled per test.
 *
 * @module components/layout/sidebar.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'

const pathnameRef = vi.hoisted(() => ({ current: '/dashboard' }))
vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
}))

import { Sidebar } from './sidebar.js'

beforeEach(() => {
  pathnameRef.current = '/dashboard'
})

describe('Sidebar rendering', () => {
  it('renders every grouped nav item', () => {
    // Scenario: every page from every group is present as a link.
    // Protects: NAV_GROUPS is fully rendered, not silently truncated.
    render(<Sidebar isOpen={false} />)

    for (const label of [
      'Overview',
      'Mapping',
      'Boot Lab',
      'Strict Mode',
      'Access',
      'Testing Cookbook',
    ]) {
      expect(screen.getByRole('link', { name: new RegExp(label) })).toBeInTheDocument()
    }
  })

  it('renders the group headings', () => {
    // Scenario: the four group labels from the phase's grouping rule are shown.
    // Protects: grouping structure, not a flat list.
    render(<Sidebar isOpen={false} />)

    for (const group of ['Observe', 'Failure Lab', 'Playground', 'Reference']) {
      expect(screen.getByText(group)).toBeInTheDocument()
    }
  })

  it('marks the Overview link active only on an exact root match', () => {
    // Scenario: pathname is exactly "/dashboard".
    // Protects: the `exact` flag on the Overview item.
    pathnameRef.current = '/dashboard'
    render(<Sidebar isOpen={false} />)

    expect(screen.getByRole('link', { name: /Overview/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /Mapping/ })).not.toHaveAttribute('aria-current')
  })

  it('marks a nested route active via prefix match', () => {
    // Scenario: pathname is a sub-route of a non-exact nav item.
    // Protects: prefix-based active matching for non-root pages.
    pathnameRef.current = '/dashboard/boot-lab'
    render(<Sidebar isOpen={false} />)

    expect(screen.getByRole('link', { name: /Boot Lab/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /Overview/ })).not.toHaveAttribute('aria-current')
  })

  it('calls onNavClick when a link is clicked', () => {
    // Scenario: the mobile overlay dismiss handler is wired to every link.
    // Protects: onNavClick propagation through SidebarNavItem.
    const onNavClick = vi.fn()
    render(<Sidebar isOpen onNavClick={onNavClick} />)

    screen.getByRole('link', { name: /Mapping/ }).click()
    expect(onNavClick).toHaveBeenCalledTimes(1)
  })
})
