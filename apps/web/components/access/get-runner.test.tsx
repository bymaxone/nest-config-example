/**
 * @fileoverview Unit tests for the `GetRunner` component.
 *
 * Verifies the idle state (no result yet), a resolved value with its runtime
 * type chip, the value formatting for a masked secret, and the error state.
 * `@tanstack/react-query`'s `useMutation` is mocked directly.
 *
 * @module components/access/get-runner.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const useMutationMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-query', () => ({
  useMutation: useMutationMock,
}))

import { GetRunner } from './get-runner.js'

describe('GetRunner rendering', () => {
  it('renders only the run button before any run', () => {
    // Scenario: no mutation has run yet.
    // Protects: the idle branch, no value/type/error rendered.
    useMutationMock.mockReturnValue({ mutate: vi.fn(), data: undefined, isError: false })
    render(<GetRunner path="server.port" />)

    expect(screen.getByRole('button', { name: /run get/i })).toBeInTheDocument()
  })

  it('renders the resolved value and its runtime-type chip', () => {
    // Scenario: a successful run resolving a numeric leaf.
    // Protects: formatValue's number branch and the runtimeType chip.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: { path: 'server.port', value: 3001, runtimeType: 'number' },
      isError: false,
    })
    render(<GetRunner path="server.port" />)

    expect(screen.getByText('3001')).toBeInTheDocument()
    expect(screen.getByText('number')).toBeInTheDocument()
  })

  it('renders a masked secret value exactly as the API sent it', () => {
    // Scenario: the resolved leaf is a classified secret, already masked server-side.
    // Protects: formatValue's string branch rendering the mask placeholder unchanged.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: { path: 'auth.jwtSecret', value: '********', runtimeType: 'string' },
      isError: false,
    })
    render(<GetRunner path="auth.jwtSecret" />)

    expect(screen.getByText('********')).toBeInTheDocument()
  })

  it('renders the error message when the mutation fails', () => {
    // Scenario: the resolution failed (e.g. an unknown path).
    // Protects: the isError branch.
    useMutationMock.mockReturnValue({ mutate: vi.fn(), data: undefined, isError: true })
    render(<GetRunner path="server.port" />)

    expect(screen.getByText('Unable to resolve this path.')).toBeInTheDocument()
  })

  it('calls mutate with the given path when the button is clicked', () => {
    // Scenario: the user triggers the run.
    // Protects: the onClick wiring to mutation.mutate(path).
    const mutate = vi.fn()
    useMutationMock.mockReturnValue({ mutate, data: undefined, isError: false })
    render(<GetRunner path="server.port" />)

    screen.getByRole('button', { name: /run get/i }).click()
    expect(mutate).toHaveBeenCalledWith('server.port')
  })
})
