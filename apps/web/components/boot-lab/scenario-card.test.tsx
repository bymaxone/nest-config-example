/**
 * @fileoverview Unit tests for the `ScenarioCard` component.
 *
 * Verifies the expected-outcome badges (exit class, strict, plants-secret,
 * issue codes), the disabled run action while another run is in flight, and
 * the onRun callback wiring.
 *
 * @module components/boot-lab/scenario-card.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import { ScenarioCard } from './scenario-card.js'
import type { ScenarioView } from '@/lib/api-client'

const SCENARIO: ScenarioView = {
  id: 'invalid-values',
  title: 'Invalid values',
  description: 'Three violations at once.',
  strict: false,
  expected: {
    exitClass: 'validation',
    issueCodes: ['BYMAX_CONFIG_INVALID'],
    issueCount: 3,
  },
  plantsSecret: false,
}

describe('ScenarioCard rendering', () => {
  it('renders the title, description, and exit-class badge', () => {
    // Scenario: a validation-class scenario.
    // Protects: title/description text and the exit-class badge label.
    render(<ScenarioCard scenario={SCENARIO} selected={false} disabled={false} onRun={vi.fn()} />)

    expect(screen.getByText('Invalid values')).toBeInTheDocument()
    expect(screen.getByText('Three violations at once.')).toBeInTheDocument()
    expect(screen.getByText('validation')).toBeInTheDocument()
  })

  it('renders one badge per declared issue code', () => {
    // Scenario: a scenario declaring one issue code.
    // Protects: the issueCodes.map badge rendering.
    render(<ScenarioCard scenario={SCENARIO} selected={false} disabled={false} onRun={vi.fn()} />)

    expect(screen.getByText('BYMAX_CONFIG_INVALID')).toBeInTheDocument()
  })

  it('renders the strict chip only when the scenario runs in strict mode', () => {
    // Scenario: comparing a non-strict and a strict scenario.
    // Protects: the conditional strict badge.
    const { rerender } = render(
      <ScenarioCard scenario={SCENARIO} selected={false} disabled={false} onRun={vi.fn()} />,
    )
    expect(screen.queryByText('strict')).not.toBeInTheDocument()

    rerender(
      <ScenarioCard
        scenario={{ ...SCENARIO, strict: true }}
        selected={false}
        disabled={false}
        onRun={vi.fn()}
      />,
    )
    expect(screen.getByText('strict')).toBeInTheDocument()
  })

  it('renders the plants-secret chip only when the scenario plants one', () => {
    // Scenario: a scenario that plants a fake secret.
    // Protects: the conditional plantsSecret badge.
    render(
      <ScenarioCard
        scenario={{ ...SCENARIO, plantsSecret: true }}
        selected={false}
        disabled={false}
        onRun={vi.fn()}
      />,
    )
    expect(screen.getByText('plants secret')).toBeInTheDocument()
  })

  it('disables the run button while another run is in flight', () => {
    // Scenario: disabled=true (a run is already running).
    // Protects: the disabled prop reaching the Button element.
    render(<ScenarioCard scenario={SCENARIO} selected={false} disabled onRun={vi.fn()} />)

    expect(screen.getByRole('button', { name: /run scenario/i })).toBeDisabled()
  })

  it('calls onRun with the scenario id when the run button is clicked', () => {
    // Scenario: the user clicks "Run scenario".
    // Protects: the onRun callback wiring and its argument.
    const onRun = vi.fn()
    render(<ScenarioCard scenario={SCENARIO} selected={false} disabled={false} onRun={onRun} />)

    screen.getByRole('button', { name: /run scenario/i }).click()
    expect(onRun).toHaveBeenCalledWith('invalid-values')
  })

  it('accents the card and header when the scenario is selected', () => {
    // Scenario: this card is the currently selected/running scenario.
    // Protects: the selected branch on the card border and the header accent.
    const { container } = render(
      <ScenarioCard scenario={SCENARIO} selected disabled={false} onRun={vi.fn()} />,
    )

    expect(container.querySelector('[class*="border-[rgba(255,98,36,0.4)]"]')).not.toBeNull()
  })

  it('renders a success exit-class badge for a success scenario', () => {
    // Scenario: a scenario whose expected exit class is success.
    // Protects: the success branch of the exit-class badge variant.
    const success: ScenarioView = {
      ...SCENARIO,
      id: 'valid',
      expected: { exitClass: 'success', issueCodes: [] },
    }
    render(<ScenarioCard scenario={success} selected={false} disabled={false} onRun={vi.fn()} />)

    expect(screen.getByText('success')).toBeInTheDocument()
  })
})
