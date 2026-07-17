/**
 * @fileoverview Unit tests for the `useBootLabRun` state machine hook.
 *
 * Verifies the idle -> running -> polling -> done happy path, and the busy
 * (409), disabled (403), and generic-error control conditions. `lib/api-client`
 * is mocked so no network call ever leaves the test process.
 *
 * @module hooks/use-boot-lab-run.test
 */

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

vi.mock('@/lib/api-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api-client')>('@/lib/api-client')
  return { ...actual, postBootLabRun: vi.fn(), getBootLabRun: vi.fn() }
})

import { ApiClientError, getBootLabRun, postBootLabRun } from '@/lib/api-client'
import type { BootLabRunView } from '@/lib/api-client'
import { useBootLabRun } from './use-boot-lab-run.js'

const RUN_VIEW: BootLabRunView = {
  id: 'run-1',
  scenarioId: 'valid',
  startedAt: '2026-01-01T00:00:00.000Z',
  outcome: 'success',
  exitCode: 0,
  durationMs: 12.3,
  timedOut: false,
  detectedCodes: [],
  proofs: { expectedCodesMatched: true },
}

/** Build a fresh QueryClientProvider wrapper for each test's renderHook call. */
function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useBootLabRun', () => {
  it('starts idle with no result', () => {
    // Scenario: initial render before any run is triggered.
    // Protects: the idle default state.
    const { result } = renderHook(() => useBootLabRun(), { wrapper })
    expect(result.current.status).toBe('idle')
    expect(result.current.result).toBeUndefined()
  })

  it('transitions running -> polling -> done on a successful run', async () => {
    // Scenario: the POST resolves, then the GET lookup resolves the same run.
    // Protects: the full happy-path state sequence.
    vi.mocked(postBootLabRun).mockResolvedValue(RUN_VIEW)
    vi.mocked(getBootLabRun).mockResolvedValue(RUN_VIEW)

    const { result } = renderHook(() => useBootLabRun(), { wrapper })

    act(() => {
      result.current.run('valid')
    })

    await waitFor(() => expect(result.current.status).toBe('done'))
    expect(result.current.result).toEqual(RUN_VIEW)
    // TanStack Query's mutationFn also receives an internal context object as a
    // second argument; only the scenario id matters to this hook's contract.
    expect(vi.mocked(postBootLabRun).mock.calls[0]?.[0]).toBe('valid')
    expect(getBootLabRun).toHaveBeenCalledWith('run-1')
  })

  it('surfaces a 409 as the busy status', async () => {
    // Scenario: the runner rejects because a probe is already in flight.
    // Protects: classifyRunError's 409 branch.
    vi.mocked(postBootLabRun).mockRejectedValue(
      new ApiClientError({ ok: false, status: 409, message: 'a probe run is already in progress' }),
    )

    const { result } = renderHook(() => useBootLabRun(), { wrapper })
    act(() => {
      result.current.run('valid')
    })

    await waitFor(() => expect(result.current.status).toBe('busy'))
    expect(result.current.errorMessage).toBe('a probe run is already in progress')
  })

  it('surfaces a 403 as the disabled status', async () => {
    // Scenario: features.bootLab is off.
    // Protects: classifyRunError's 403 branch.
    vi.mocked(postBootLabRun).mockRejectedValue(
      new ApiClientError({ ok: false, status: 403, message: 'the Boot Lab is disabled' }),
    )

    const { result } = renderHook(() => useBootLabRun(), { wrapper })
    act(() => {
      result.current.run('valid')
    })

    await waitFor(() => expect(result.current.status).toBe('disabled'))
  })

  it('surfaces any other ApiClientError as the generic error status', async () => {
    // Scenario: an unknown scenario id (404).
    // Protects: classifyRunError's fallback branch for ApiClientError.
    vi.mocked(postBootLabRun).mockRejectedValue(
      new ApiClientError({ ok: false, status: 404, message: 'unknown scenario: nope' }),
    )

    const { result } = renderHook(() => useBootLabRun(), { wrapper })
    act(() => {
      result.current.run('nope')
    })

    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.errorMessage).toBe('unknown scenario: nope')
  })

  it('surfaces a non-ApiClientError as a generic error with a fallback message', async () => {
    // Scenario: an unexpected thrown value that is not an ApiClientError.
    // Protects: classifyRunError's non-ApiClientError fallback.
    vi.mocked(postBootLabRun).mockRejectedValue(new Error('boom'))

    const { result } = renderHook(() => useBootLabRun(), { wrapper })
    act(() => {
      result.current.run('valid')
    })

    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.errorMessage).toBe('an unexpected error occurred')
  })

  it('resets back to idle and clears the prior result', async () => {
    // Scenario: reset() is called after a completed run.
    // Protects: the reset action clears runId and control state.
    vi.mocked(postBootLabRun).mockResolvedValue(RUN_VIEW)
    vi.mocked(getBootLabRun).mockResolvedValue(RUN_VIEW)

    const { result } = renderHook(() => useBootLabRun(), { wrapper })
    act(() => {
      result.current.run('valid')
    })
    await waitFor(() => expect(result.current.status).toBe('done'))

    act(() => {
      result.current.reset()
    })
    expect(result.current.status).toBe('idle')
    expect(result.current.result).toBeUndefined()
  })
})
