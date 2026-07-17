/**
 * @fileoverview Unit tests for the `useStrictContrast` hook.
 *
 * Verifies the idle -> running -> done sequence (both scenarios run, in
 * order), and the error branch when the first run fails. `lib/api-client` is
 * mocked so no network call ever leaves the test process.
 *
 * @module hooks/use-strict-contrast.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

vi.mock('@/lib/api-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api-client')>('@/lib/api-client')
  return { ...actual, postBootLabRun: vi.fn() }
})

import { ApiClientError, postBootLabRun } from '@/lib/api-client'
import type { BootLabRunView } from '@/lib/api-client'
import { useStrictContrast } from './use-strict-contrast.js'

function buildRun(
  scenarioId: string,
  detectedCodes: readonly BootLabRunView['detectedCodes'][number][] = [],
): BootLabRunView {
  return {
    id: `run-${scenarioId}`,
    scenarioId,
    startedAt: '2026-01-01T00:00:00.000Z',
    outcome: detectedCodes.length > 0 ? 'validation-failure' : 'success',
    exitCode: detectedCodes.length > 0 ? 1 : 0,
    durationMs: 5,
    timedOut: false,
    detectedCodes,
    proofs: { expectedCodesMatched: true },
  }
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useStrictContrast', () => {
  it('starts idle with no result', () => {
    // Scenario: initial render before run() is called.
    // Protects: the idle default state.
    const { result } = renderHook(() => useStrictContrast('valid', 'strict-unknown'), { wrapper })
    expect(result.current.status).toBe('idle')
    expect(result.current.result).toBeUndefined()
  })

  it('runs the valid scenario before the strict scenario, and resolves both', async () => {
    // Scenario: both runs succeed in sequence.
    // Protects: the sequential await ordering and the paired result shape.
    const validRun = buildRun('valid')
    const strictRun = buildRun('strict-unknown', ['BYMAX_CONFIG_UNKNOWN_KEY'])
    vi.mocked(postBootLabRun).mockResolvedValueOnce(validRun).mockResolvedValueOnce(strictRun)

    const { result } = renderHook(() => useStrictContrast('valid', 'strict-unknown'), { wrapper })
    act(() => {
      result.current.run()
    })

    await waitFor(() => expect(result.current.status).toBe('done'))
    expect(result.current.result).toEqual({ valid: validRun, strictUnknown: strictRun })
    expect(vi.mocked(postBootLabRun).mock.calls[0]?.[0]).toBe('valid')
    expect(vi.mocked(postBootLabRun).mock.calls[1]?.[0]).toBe('strict-unknown')
  })

  it('surfaces the ApiClientError message when the first run fails', async () => {
    // Scenario: the non-strict run itself fails (e.g. Boot Lab disabled).
    // Protects: the error branch and message passthrough.
    vi.mocked(postBootLabRun).mockRejectedValue(
      new ApiClientError({ ok: false, status: 403, message: 'the Boot Lab is disabled' }),
    )

    const { result } = renderHook(() => useStrictContrast('valid', 'strict-unknown'), { wrapper })
    act(() => {
      result.current.run()
    })

    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.errorMessage).toBe('the Boot Lab is disabled')
  })

  it('reports running while the mutation is in flight', async () => {
    // Scenario: run() was called and the first promise has not resolved yet.
    // Protects: the isPending -> running status branch.
    vi.mocked(postBootLabRun).mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useStrictContrast('valid', 'strict-unknown'), { wrapper })
    act(() => {
      result.current.run()
    })

    await waitFor(() => expect(result.current.status).toBe('running'))
  })
})
