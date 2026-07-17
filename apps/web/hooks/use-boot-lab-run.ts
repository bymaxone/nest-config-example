/**
 * @fileoverview The Boot Lab run state machine: triggers a scenario run,
 * follows up with a lookup of the recorded run, and classifies the control
 * conditions (busy, disabled) the API surfaces as typed states rather than
 * generic errors. The API awaits the whole probe launch before its POST
 * response returns, so the follow-up GET always resolves on its first poll;
 * the polling still runs through TanStack Query, matching this app's
 * polling-only rule for server state.
 * @layer hooks
 */

'use client'

import { useCallback, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'

import { ApiClientError, getBootLabRun, postBootLabRun } from '@/lib/api-client'
import type { BootLabRunView } from '@/lib/api-client'

/** The run state machine's phase. */
export type BootLabRunStatus =
  'idle' | 'running' | 'polling' | 'done' | 'busy' | 'disabled' | 'error'

/** The hook's return shape. */
export interface UseBootLabRunResult {
  /** The current phase of the run state machine. */
  readonly status: BootLabRunStatus
  /** The completed run's response view, once `status` is `'done'`. */
  readonly result: BootLabRunView | undefined
  /** A human-readable message for the `'error'` status. */
  readonly errorMessage: string | undefined
  /** Trigger a run for the given scenario id. */
  readonly run: (scenarioId: string) => void
  /** Reset back to `'idle'`, clearing any prior result or error. */
  readonly reset: () => void
}

/** Classify a failed run trigger into its status and message. */
function classifyRunError(error: unknown): { status: BootLabRunStatus; message: string } {
  if (error instanceof ApiClientError) {
    if (error.status === 409) return { status: 'busy', message: error.message }
    if (error.status === 403) return { status: 'disabled', message: error.message }
    return { status: 'error', message: error.message }
  }
  return { status: 'error', message: 'an unexpected error occurred' }
}

/**
 * Drive the Boot Lab run flow: trigger a scenario, then look up the recorded run.
 *
 * @returns The current status, the completed result once available, and the
 * `run`/`reset` actions.
 */
export function useBootLabRun(): UseBootLabRunResult {
  const [runId, setRunId] = useState<string | undefined>(undefined)
  const [controlState, setControlState] = useState<{
    status: BootLabRunStatus
    message: string | undefined
  }>({ status: 'idle', message: undefined })

  const trigger = useMutation({
    mutationFn: postBootLabRun,
    onMutate: () => {
      setControlState({ status: 'running', message: undefined })
    },
    onSuccess: (view) => {
      setRunId(view.id)
    },
    onError: (error) => {
      setControlState(classifyRunError(error))
    },
  })

  const lookup = useQuery({
    queryKey: ['boot-lab', 'run', runId],
    queryFn: () => getBootLabRun(runId as string),
    enabled: runId !== undefined,
    // The run is already final by the time the id exists; one fast poll is
    // enough, but polling (not a one-shot fetch) keeps this hook consistent
    // with the app's TanStack-Query-polling-only rule for server state.
    refetchInterval: (query) => (query.state.data === undefined ? 500 : false),
  })

  const run = useCallback(
    (scenarioId: string) => {
      setRunId(undefined)
      trigger.mutate(scenarioId)
    },
    [trigger],
  )

  const reset = useCallback(() => {
    setRunId(undefined)
    setControlState({ status: 'idle', message: undefined })
  }, [])

  if (lookup.data !== undefined) {
    return { status: 'done', result: lookup.data, errorMessage: undefined, run, reset }
  }

  const status = runId !== undefined ? 'polling' : controlState.status
  return { status, result: undefined, errorMessage: controlState.message, run, reset }
}
