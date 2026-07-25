/**
 * @fileoverview Unit tests for the `MutateCard` component.
 *
 * Verifies the idle state, a successful probe result (threw=true, the
 * expected outcome), a regression result (threw=false, rendered as a
 * destructive badge), and the error state. `useMutation` is mocked directly.
 *
 * @module components/access/mutate-card.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

const useMutationMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-query', () => ({
  useMutation: useMutationMock,
}))

import { MutateCard } from './mutate-card.js'

describe('MutateCard rendering', () => {
  it('renders only the attempt button before any run', () => {
    // Scenario: no mutation has run yet.
    // Protects: the idle branch, no result fields rendered.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: undefined,
      isError: false,
      isPending: false,
    })
    render(<MutateCard />)

    expect(screen.getByRole('button', { name: /attempt mutation/i })).toBeInTheDocument()
    expect(screen.queryByText('threw')).not.toBeInTheDocument()
  })

  it('renders the expected result: threw=true, valueUnchanged=true', () => {
    // Scenario: the deep-freeze contract holds (the expected outcome).
    // Protects: the default-badge branches for a healthy probe result.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: {
        threw: true,
        errorName: 'TypeError',
        message: 'Cannot assign to read only property',
        valueUnchanged: true,
      },
      isError: false,
      isPending: false,
    })
    render(<MutateCard />)

    expect(screen.getAllByText('true')).toHaveLength(2)
    expect(screen.getByText('TypeError')).toBeInTheDocument()
    expect(screen.getByText('Cannot assign to read only property')).toBeInTheDocument()
  })

  it('renders a regression result with destructive badges', () => {
    // Scenario: immutability regressed (threw=false); still fully reported.
    // Protects: the destructive-badge branch for an unhealthy probe result.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: { threw: false, errorName: '', message: '', valueUnchanged: false },
      isError: false,
      isPending: false,
    })
    render(<MutateCard />)

    expect(screen.getAllByText('false')).toHaveLength(2)
    expect(screen.getAllByText('—')).toHaveLength(2)
  })

  it('renders the error message when the probe request fails', () => {
    // Scenario: the API call itself failed.
    // Protects: the isError branch.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: undefined,
      isError: true,
      isPending: false,
    })
    render(<MutateCard />)

    expect(screen.getByText('Unable to run the mutation probe.')).toBeInTheDocument()
  })

  it('disables the attempt button while the mutation is pending', () => {
    // Scenario: a request is in flight.
    // Protects: the isPending -> disabled wiring.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: undefined,
      isError: false,
      isPending: true,
    })
    render(<MutateCard />)

    expect(screen.getByRole('button', { name: /attempt mutation/i })).toBeDisabled()
  })

  it('triggers the mutation when the attempt button is clicked', () => {
    // Scenario: the user runs the immutability probe.
    // Protects: the onClick wiring to mutation.mutate().
    const mutate = vi.fn()
    useMutationMock.mockReturnValue({ mutate, data: undefined, isError: false, isPending: false })
    render(<MutateCard />)

    fireEvent.click(screen.getByRole('button', { name: /attempt mutation/i }))

    expect(mutate).toHaveBeenCalledTimes(1)
  })
})
