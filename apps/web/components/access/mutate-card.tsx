/**
 * @fileoverview Runs the deep-freeze mutation probe (`POST /access/mutate`)
 * and renders its caught `TypeError`, proving the returned configuration is
 * immutable at runtime, not just by its `readonly` compile-time typing.
 * @layer components/access
 */

'use client'

import { Lock } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { postAccessMutate } from '@/lib/api-client'
import type { MutationProbeResult } from '@/lib/api-client'

interface MutationResultListProps {
  readonly result: MutationProbeResult
}

/** The threw/errorName/message/valueUnchanged result, rendered as a definition list. */
function MutationResultList({ result }: MutationResultListProps) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-sm">
      <dt className="text-[rgba(255,255,255,0.45)]">threw</dt>
      <dd>
        <Badge variant={result.threw ? 'default' : 'destructive'}>{String(result.threw)}</Badge>
      </dd>
      <dt className="text-[rgba(255,255,255,0.45)]">errorName</dt>
      <dd>{result.errorName || '—'}</dd>
      <dt className="text-[rgba(255,255,255,0.45)]">message</dt>
      <dd>{result.message || '—'}</dd>
      <dt className="text-[rgba(255,255,255,0.45)]">valueUnchanged</dt>
      <dd>
        <Badge variant={result.valueUnchanged ? 'default' : 'destructive'}>
          {String(result.valueUnchanged)}
        </Badge>
      </dd>
    </dl>
  )
}

/**
 * Render the immutability mutation probe card.
 */
export function MutateCard() {
  const mutation = useMutation({ mutationFn: postAccessMutate })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Lock className="h-4 w-4 text-[#ff6224]" />
          Mutation probe
        </CardTitle>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          Attempts to write a nested, non-secret leaf on the frozen configuration.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button
          type="button"
          size="sm"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="w-fit"
        >
          Attempt mutation
        </Button>

        {mutation.data !== undefined && <MutationResultList result={mutation.data} />}

        {mutation.isError && (
          <p className="text-sm text-[rgba(255,120,120,0.8)]">Unable to run the mutation probe.</p>
        )}
      </CardContent>
    </Card>
  )
}
