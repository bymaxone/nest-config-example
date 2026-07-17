/**
 * @fileoverview Unit tests for the `RunResultPanel` component.
 *
 * Verifies the outcome badge per outcome type, the duration/exit-code line,
 * the detected-code badges, and the two proof chips (expected codes matched,
 * planted value absent) rendering only when their proof is true.
 *
 * @module components/boot-lab/run-result-panel.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { RunResultPanel } from './run-result-panel.js'
import type { BootLabRunView } from '@/lib/api-client'

const BASE: BootLabRunView = {
  id: 'run-1',
  scenarioId: 'valid',
  startedAt: '2026-01-01T00:00:00.000Z',
  outcome: 'success',
  exitCode: 0,
  durationMs: 4.5,
  timedOut: false,
  detectedCodes: [],
  proofs: { expectedCodesMatched: true },
}

describe('RunResultPanel rendering', () => {
  it('renders the success outcome badge and the duration/exit-code line', () => {
    // Scenario: a clean success run.
    // Protects: outcomeBadge's success branch and the summary line.
    render(<RunResultPanel result={BASE} />)

    expect(screen.getByText('success')).toBeInTheDocument()
    expect(screen.getByText(/exit 0 · 4.5 ms/)).toBeInTheDocument()
  })

  it('renders the validation-failure outcome badge', () => {
    // Scenario: a scenario expected to fail validation.
    // Protects: outcomeBadge's validation-failure branch.
    render(<RunResultPanel result={{ ...BASE, outcome: 'validation-failure', exitCode: 1 }} />)

    expect(screen.getByText('validation failure')).toBeInTheDocument()
  })

  it('renders the infrastructure outcome badge', () => {
    // Scenario: a spawn/timeout failure unrelated to library validation.
    // Protects: outcomeBadge's infrastructure fallback branch.
    render(<RunResultPanel result={{ ...BASE, outcome: 'infrastructure', exitCode: null }} />)

    expect(screen.getByText('infrastructure')).toBeInTheDocument()
    expect(screen.getByText(/exit signal/)).toBeInTheDocument()
  })

  it('renders a timed-out badge when the run was force-killed', () => {
    // Scenario: the hard timeout killed the probe.
    // Protects: the conditional timedOut badge.
    render(<RunResultPanel result={{ ...BASE, timedOut: true }} />)

    expect(screen.getByText('timed out')).toBeInTheDocument()
  })

  it('renders one badge per detected issue code', () => {
    // Scenario: two issue codes detected in the captured output.
    // Protects: the detectedCodes.map badge rendering.
    render(
      <RunResultPanel
        result={{ ...BASE, detectedCodes: ['BYMAX_CONFIG_MISSING', 'BYMAX_CONFIG_INVALID'] }}
      />,
    )

    expect(screen.getByText('BYMAX_CONFIG_MISSING')).toBeInTheDocument()
    expect(screen.getByText('BYMAX_CONFIG_INVALID')).toBeInTheDocument()
  })

  it('renders the expected-codes-matched chip only when that proof is true', () => {
    // Scenario: comparing a matched and an unmatched proof.
    // Protects: the conditional expectedCodesMatched chip.
    const { rerender } = render(
      <RunResultPanel result={{ ...BASE, proofs: { expectedCodesMatched: false } }} />,
    )
    expect(screen.queryByText('expected codes matched')).not.toBeInTheDocument()

    rerender(<RunResultPanel result={{ ...BASE, proofs: { expectedCodesMatched: true } }} />)
    expect(screen.getByText('expected codes matched')).toBeInTheDocument()
  })

  it('renders the planted-value-absent chip only when that proof is true', () => {
    // Scenario: a secret-planting scenario whose report never echoes the secret.
    // Protects: the conditional plantedSecretAbsent chip, undefined vs true.
    const { rerender } = render(
      <RunResultPanel result={{ ...BASE, proofs: { expectedCodesMatched: true } }} />,
    )
    expect(screen.queryByText('planted value absent')).not.toBeInTheDocument()

    rerender(
      <RunResultPanel
        result={{ ...BASE, proofs: { expectedCodesMatched: true, plantedSecretAbsent: true } }}
      />,
    )
    expect(screen.getByText('planted value absent')).toBeInTheDocument()
  })

  it('renders the captured report verbatim in a terminal block', () => {
    // Scenario: a run with a captured, aggregated report.
    // Protects: reportText passthrough to TerminalBlock without reformatting.
    render(<RunResultPanel result={{ ...BASE, reportText: 'BYMAX_CONFIG_INVALID: line one' }} />)

    expect(screen.getByText('BYMAX_CONFIG_INVALID: line one')).toBeInTheDocument()
  })

  it('renders no terminal block when reportText is absent', () => {
    // Scenario: a success run with no aggregated report.
    // Protects: the conditional TerminalBlock rendering.
    const { container } = render(<RunResultPanel result={BASE} />)
    expect(container.querySelector('pre')).not.toBeInTheDocument()
  })
})
