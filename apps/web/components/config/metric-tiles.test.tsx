/**
 * @fileoverview Unit tests for the `MetricTiles` component.
 *
 * Verifies the loading placeholder for undefined metrics, the formatted
 * validation duration, and the strict/non-strict label branches.
 *
 * @module components/config/metric-tiles.test
 */

// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { MetricTiles } from './metric-tiles.js'

describe('MetricTiles rendering', () => {
  it('renders the loading placeholder for every undefined metric', () => {
    // Scenario: every query is still pending.
    // Protects: the "—" fallback branches across all numeric tiles.
    render(
      <MetricTiles
        status={undefined}
        validationDurationMs={undefined}
        namespaceCount={undefined}
        leafCount={undefined}
        strict={undefined}
      />,
    )

    expect(screen.getByText('checking')).toBeInTheDocument()
    // Validation, namespaces, leaves, and the strict badge all fall back to "—".
    expect(screen.getAllByText('—')).toHaveLength(4)
  })

  it('formats the validation duration to two decimal places', () => {
    // Scenario: a resolved metric set with a fractional duration.
    // Protects: formatMs's toFixed(2) formatting.
    render(
      <MetricTiles
        status="up"
        validationDurationMs={1.2345}
        namespaceCount={8}
        leafCount={13}
        strict={false}
      />,
    )

    expect(screen.getByText('1.23 ms')).toBeInTheDocument()
    expect(screen.getByText('non-strict')).toBeInTheDocument()
  })

  it('labels the strict tile "strict" when the app registers strict mode', () => {
    // Scenario: strict=true.
    // Protects: formatStrict's true branch.
    render(
      <MetricTiles status="up" validationDurationMs={1} namespaceCount={8} leafCount={13} strict />,
    )

    expect(screen.getByText('strict')).toBeInTheDocument()
  })
})
