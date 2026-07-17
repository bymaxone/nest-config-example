/**
 * @fileoverview Unit tests for the `HasRunner` component.
 *
 * Verifies the run button, the present/absent badge, the optional-leaf
 * explainer shown only for an absent `mail.replyTo`, the error state, and the
 * mutate wiring. `useMutation` is mocked directly.
 *
 * @module components/access/has-runner.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

const useMutationMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-query', () => ({
  useMutation: useMutationMock,
}))

import { HasRunner } from './has-runner.js'

describe('HasRunner', () => {
  it('renders only the run button before any check', () => {
    // Scenario: no check has run yet.
    // Protects: the idle branch, no badge or explainer rendered.
    useMutationMock.mockReturnValue({ mutate: vi.fn(), data: undefined, isError: false })
    render(<HasRunner path="server.port" />)

    expect(screen.getByRole('button', { name: /run has/i })).toBeInTheDocument()
    expect(screen.queryByText('present')).not.toBeInTheDocument()
  })

  it('renders a present badge for a defined leaf', () => {
    // Scenario: the checked path resolves to a defined value.
    // Protects: the present-badge branch.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: { path: 'server.port', present: true },
      isError: false,
    })
    render(<HasRunner path="server.port" />)

    expect(screen.getByText('present')).toBeInTheDocument()
  })

  it('shows the optional-leaf explainer for an absent mail.replyTo', () => {
    // Scenario: the app's one optional leaf checks as absent.
    // Protects: the absent badge and the mail.replyTo explainer branch.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: { path: 'mail.replyTo', present: false },
      isError: false,
    })
    render(<HasRunner path="mail.replyTo" />)

    expect(screen.getByText('absent')).toBeInTheDocument()
    expect(screen.getByText(/one optional leaf/i)).toBeInTheDocument()
  })

  it('omits the explainer for a non-optional absent leaf', () => {
    // Scenario: an absent result for a path that is not the optional leaf.
    // Protects: the false branch of the path-equals-optional-leaf guard.
    useMutationMock.mockReturnValue({
      mutate: vi.fn(),
      data: { path: 'server.port', present: false },
      isError: false,
    })
    render(<HasRunner path="server.port" />)

    expect(screen.getByText('absent')).toBeInTheDocument()
    expect(screen.queryByText(/one optional leaf/i)).not.toBeInTheDocument()
  })

  it('renders the error message when the check fails', () => {
    // Scenario: the has request itself failed.
    // Protects: the isError branch.
    useMutationMock.mockReturnValue({ mutate: vi.fn(), data: undefined, isError: true })
    render(<HasRunner path="server.port" />)

    expect(screen.getByText('unable to check this path')).toBeInTheDocument()
  })

  it('calls mutate with the given path when the button is clicked', () => {
    // Scenario: the user triggers the check.
    // Protects: the onClick wiring to mutation.mutate(path).
    const mutate = vi.fn()
    useMutationMock.mockReturnValue({ mutate, data: undefined, isError: false })
    render(<HasRunner path="server.port" />)

    fireEvent.click(screen.getByRole('button', { name: /run has/i }))

    expect(mutate).toHaveBeenCalledWith('server.port')
  })
})
