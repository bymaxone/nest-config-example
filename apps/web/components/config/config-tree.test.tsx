/**
 * @fileoverview Unit tests for the `ConfigTree` component.
 *
 * Verifies rendering of nested groups, leaf values, the masked-secret styling,
 * collapse/expand interaction, and the annotated-leaf shape reused by the
 * Access page's `GET /access/all` tree.
 *
 * @module components/config/config-tree.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

import { ConfigTree } from './config-tree.js'

describe('ConfigTree rendering', () => {
  it('renders nested namespace groups and their leaves', () => {
    // Scenario: a two-level tree with one namespace and two leaves.
    // Protects: recursive rendering of records into collapsible groups.
    render(<ConfigTree tree={{ server: { port: 3001, env: 'development' } }} />)

    expect(screen.getByText('server')).toBeInTheDocument()
    expect(screen.getByText('port:')).toBeInTheDocument()
    expect(screen.getByText('3001')).toBeInTheDocument()
    expect(screen.getByText('env:')).toBeInTheDocument()
    expect(screen.getByText('development')).toBeInTheDocument()
  })

  it('renders a deeper nested object as its own collapsible group', () => {
    // Scenario: a leaf whose value is itself an object (e.g. nested.diagnostics).
    // Protects: recursion beyond the two-level namespace.leaf convention.
    render(<ConfigTree tree={{ nested: { diagnostics: { level: 'basic', sampleRate: 0.1 } } }} />)

    expect(screen.getByText('diagnostics')).toBeInTheDocument()
    expect(screen.getByText('level:')).toBeInTheDocument()
    expect(screen.getByText('basic')).toBeInTheDocument()
  })

  it('treats a { value, runtimeType } node as an annotated leaf, not a group', () => {
    // Scenario: the Access page's annotated tree shape.
    // Protects: asAnnotatedLeaf's exact-two-key detection.
    render(<ConfigTree tree={{ server: { port: { value: 3001, runtimeType: 'number' } } }} />)

    expect(screen.getByText('port:')).toBeInTheDocument()
    expect(screen.getByText('3001')).toBeInTheDocument()
    expect(screen.getByText('number')).toBeInTheDocument()
    // No further nesting group should exist for the leaf's own keys.
    expect(screen.queryByText('value:')).not.toBeInTheDocument()
  })

  it('applies the masked-secret style to a leaf holding the mask placeholder', () => {
    // Scenario: a secret leaf value arrives already masked by the API.
    // Protects: the italic/orange styling branch keyed on the mask placeholder.
    render(<ConfigTree tree={{ auth: { jwtSecret: '********' } }} />)

    expect(screen.getByText('********')).toHaveClass('italic')
  })

  it('collapses a group when its toggle is clicked', () => {
    // Scenario: the user clicks a namespace's collapse button.
    // Protects: the open/closed toggle state.
    render(<ConfigTree tree={{ server: { port: 3001 } }} />)

    expect(screen.getByText('port:')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /server/ }))
    expect(screen.queryByText('port:')).not.toBeInTheDocument()
  })

  it('formats a boolean leaf via JSON.stringify', () => {
    // Scenario: a non-string, non-null leaf value.
    // Protects: the formatLeaf fallback branch.
    render(<ConfigTree tree={{ features: { bootLab: true } }} />)

    expect(screen.getByText('true')).toBeInTheDocument()
  })

  it('formats a null leaf as the literal string "null"', () => {
    // Scenario: an unset optional leaf resolves to null.
    // Protects: the formatLeaf null branch.
    render(<ConfigTree tree={{ mail: { replyTo: null } }} />)

    expect(screen.getByText('null')).toBeInTheDocument()
  })
})
