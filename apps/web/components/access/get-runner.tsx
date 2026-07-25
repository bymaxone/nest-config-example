/**
 * @fileoverview Runs `GET /access/get` for a chosen path and renders the
 * resolved value alongside its inferred runtime type. A masked secret arrives
 * already masked by the API and is rendered exactly as sent.
 * @layer components/access
 */

'use client'

import { useMutation } from '@tanstack/react-query'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatAnnotatedValue } from '@/lib/format-config-value'
import { getAccessValue } from '@/lib/api-client'

interface GetRunnerProps {
  readonly path: string
}

/**
 * Render the `get` runner: a button that resolves the given path's value and type.
 *
 * @param props - The component props.
 * @param props.path - The dot-path to resolve.
 */
export function GetRunner({ path }: GetRunnerProps) {
  const mutation = useMutation({ mutationFn: getAccessValue })

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" size="sm" onClick={() => mutation.mutate(path)} className="w-fit">
        Run get(&quot;{path}&quot;)
      </Button>
      {mutation.data !== undefined && (
        <div className="flex items-center gap-2 font-mono text-sm">
          <span className="text-[#ff9d6c]">
            {formatAnnotatedValue(mutation.data.value, mutation.data.runtimeType)}
          </span>
          <Badge variant="secondary">{mutation.data.runtimeType}</Badge>
        </div>
      )}
      {mutation.isError && (
        <p className="text-sm text-[rgba(255,120,120,0.8)]">Unable to resolve this path.</p>
      )}
    </div>
  )
}
