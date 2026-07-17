/**
 * @fileoverview Drives the Strict page's side-by-side contrast: the same
 * source validated once non-strict (`valid`) and once strict
 * (`strict-unknown`), run sequentially because the Boot Lab allows only one
 * probe in flight at a time.
 * @layer hooks
 */

'use client'

import { useMutation } from '@tanstack/react-query'

import { ApiClientError, postBootLabRun } from '@/lib/api-client'
import type { BootLabRunView } from '@/lib/api-client'

/** The paired result of running both contrast scenarios. */
export interface StrictContrastResult {
  /** The non-strict run's result. */
  readonly valid: BootLabRunView
  /** The strict run's result, expected to detect `BYMAX_CONFIG_UNKNOWN_KEY`. */
  readonly strictUnknown: BootLabRunView
}

/** The contrast state machine's phase. */
export type StrictContrastStatus = 'idle' | 'running' | 'done' | 'error'

/** The hook's return shape. */
export interface UseStrictContrastResult {
  readonly status: StrictContrastStatus
  readonly result: StrictContrastResult | undefined
  readonly errorMessage: string | undefined
  readonly run: () => void
}

/** Run both contrast scenarios in sequence, respecting the Boot Lab's single-flight rule. */
async function runContrast(validId: string, strictId: string): Promise<StrictContrastResult> {
  const valid = await postBootLabRun(validId)
  const strictUnknown = await postBootLabRun(strictId)
  return { valid, strictUnknown }
}

/**
 * Drive the strict/non-strict contrast: two sequential Boot Lab runs.
 *
 * @param validId - The non-strict (contrast) scenario id.
 * @param strictId - The strict scenario id, expected to detect an unknown key.
 * @returns The current status, the paired result once available, and `run`.
 */
export function useStrictContrast(validId: string, strictId: string): UseStrictContrastResult {
  const mutation = useMutation({
    mutationFn: () => runContrast(validId, strictId),
  })

  const status: StrictContrastStatus = mutation.isPending
    ? 'running'
    : mutation.isError
      ? 'error'
      : mutation.isSuccess
        ? 'done'
        : 'idle'

  return {
    status,
    result: mutation.data,
    errorMessage: mutation.error instanceof ApiClientError ? mutation.error.message : undefined,
    run: () => mutation.mutate(),
  }
}
