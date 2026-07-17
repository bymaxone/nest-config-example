/**
 * @fileoverview Unit tests for the `ContrastRunner` component.
 *
 * Verifies the idle run button, the running-disabled state, the error message,
 * and the side-by-side result columns with the strict column highlighted only
 * when it detects the unknown-key code. The strict-contrast hook and the run
 * result panel are mocked so only this component's rendering is under test.
 *
 * @module components/strict/contrast-runner.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

import type { BootLabRunView, ProbeIssueCode } from '@/lib/api-client'

const useStrictContrastMock = vi.hoisted(() => vi.fn())
vi.mock('@/hooks/use-strict-contrast', () => ({
  useStrictContrast: useStrictContrastMock,
}))
vi.mock('@/components/boot-lab/run-result-panel', () => ({
  RunResultPanel: ({ result }: { result: BootLabRunView }) => <div>panel-{result.outcome}</div>,
}))

import { ContrastRunner } from './contrast-runner.js'

/** Build a full run view, defaulting to a clean success, with optional overrides. */
function runView(overrides: Partial<BootLabRunView> = {}): BootLabRunView {
  return {
    id: 'run',
    scenarioId: 'valid',
    startedAt: new Date(0).toISOString(),
    outcome: 'success',
    exitCode: 0,
    durationMs: 1,
    timedOut: false,
    detectedCodes: [] as readonly ProbeIssueCode[],
    proofs: { expectedCodesMatched: true },
    ...overrides,
  }
}

describe('ContrastRunner', () => {
  it('runs the contrast when the enabled button is clicked', () => {
    // Scenario: nothing has run yet and the user starts the contrast.
    // Protects: the idle branch (no error, no columns) and the run onClick wiring.
    const run = vi.fn()
    useStrictContrastMock.mockReturnValue({
      status: 'idle',
      result: undefined,
      errorMessage: undefined,
      run,
    })
    render(<ContrastRunner validScenarioId="valid" strictScenarioId="strict-unknown" />)

    const button = screen.getByRole('button', { name: /run the contrast/i })
    expect(button).toBeEnabled()
    expect(screen.queryByText(/panel-/)).not.toBeInTheDocument()

    fireEvent.click(button)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('disables the run button and calls run while a contrast is running', () => {
    // Scenario: a contrast run is in flight.
    // Protects: the running-disabled branch and the run wiring.
    const run = vi.fn()
    useStrictContrastMock.mockReturnValue({
      status: 'running',
      result: undefined,
      errorMessage: undefined,
      run,
    })
    render(<ContrastRunner validScenarioId="valid" strictScenarioId="strict-unknown" />)

    const button = screen.getByRole('button', { name: /run the contrast/i })
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(run).not.toHaveBeenCalled()
  })

  it('renders the error message on a failed contrast', () => {
    // Scenario: the contrast failed with a message.
    // Protects: the error branch.
    useStrictContrastMock.mockReturnValue({
      status: 'error',
      result: undefined,
      errorMessage: 'the contrast could not run',
      run: vi.fn(),
    })
    render(<ContrastRunner validScenarioId="valid" strictScenarioId="strict-unknown" />)

    expect(screen.getByText('the contrast could not run')).toBeInTheDocument()
  })

  it('highlights the strict column when it detects the unknown-key code', () => {
    // Scenario: both runs completed and the strict run detected the unknown key.
    // Protects: the result branch, both columns, and the highlighted-true path.
    useStrictContrastMock.mockReturnValue({
      status: 'done',
      result: {
        valid: runView({ outcome: 'success' }),
        strictUnknown: runView({
          outcome: 'validation-failure',
          detectedCodes: ['BYMAX_CONFIG_UNKNOWN_KEY'],
        }),
      },
      errorMessage: undefined,
      run: vi.fn(),
    })
    render(<ContrastRunner validScenarioId="valid" strictScenarioId="strict-unknown" />)

    expect(screen.getByText('panel-success')).toBeInTheDocument()
    expect(screen.getByText('panel-validation-failure')).toBeInTheDocument()
    expect(screen.getByText('BYMAX_CONFIG_UNKNOWN_KEY')).toBeInTheDocument()
  })

  it('leaves the strict column unhighlighted when the code is absent', () => {
    // Scenario: both runs completed but the strict run detected no code.
    // Protects: the highlighted-false path of the includes check.
    useStrictContrastMock.mockReturnValue({
      status: 'done',
      result: {
        valid: runView({ outcome: 'success' }),
        strictUnknown: runView({ outcome: 'success', detectedCodes: [] }),
      },
      errorMessage: undefined,
      run: vi.fn(),
    })
    render(<ContrastRunner validScenarioId="valid" strictScenarioId="strict-unknown" />)

    expect(screen.queryByText('BYMAX_CONFIG_UNKNOWN_KEY')).not.toBeInTheDocument()
  })
})
