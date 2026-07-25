/**
 * @fileoverview The topbar's live API status chip. Polls `GET /health` on a
 * fixed interval (TanStack Query, no WebSocket) and renders a colored dot plus
 * a short label reflecting whether apps/api is reachable.
 * @layer components/layout
 */

'use client'

import { useQuery } from '@tanstack/react-query'

import { getHealth } from '@/lib/api-client'
import { cn } from '@/lib/utils'

/** Poll interval for the health check, in milliseconds. */
const HEALTH_POLL_INTERVAL_MS = 10_000

/** Tailwind classes for the status dot per connectivity state. */
const DOT_CLASS: Record<'checking' | 'up' | 'down', string> = {
  checking: 'bg-[rgba(255,255,255,0.3)]',
  up: 'bg-emerald-400',
  down: 'bg-red-400',
}

/** Human-readable label per connectivity state. */
const LABEL: Record<'checking' | 'up' | 'down', string> = {
  checking: 'checking API',
  up: 'API online',
  down: 'API offline',
}

/**
 * Render the API connectivity chip, polling `/health` every
 * {@link HEALTH_POLL_INTERVAL_MS}.
 */
export function ApiStatusChip() {
  const { data, isError, isPending } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    refetchInterval: HEALTH_POLL_INTERVAL_MS,
  })

  const state: 'checking' | 'up' | 'down' = isPending ? 'checking' : isError ? 'down' : 'up'

  return (
    <div
      className="flex shrink-0 items-center gap-2 rounded-full border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] px-3 py-1"
      title={data ? `served ${data.servedRequests} requests` : undefined}
    >
      <span className={cn('h-2 w-2 shrink-0 rounded-full', DOT_CLASS[state])} aria-hidden="true" />
      <span className="whitespace-nowrap font-mono text-xs text-[rgba(255,255,255,0.7)]">
        {LABEL[state]}
      </span>
    </div>
  )
}
