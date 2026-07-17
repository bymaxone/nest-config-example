/**
 * @fileoverview Runs `GET /access/has` for a chosen path and renders whether
 * it resolves to a defined value, with an explainer for `mail.replyTo`, the
 * app's one optional leaf, so an absent result reads as a demonstration
 * rather than a broken query.
 * @layer components/access
 */

'use client'

import { useMutation } from '@tanstack/react-query'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getAccessHas } from '@/lib/api-client'

/** The one optional leaf in this app's schema, called out with an explainer. */
const OPTIONAL_LEAF_PATH = 'mail.replyTo'

interface HasRunnerProps {
  readonly path: string
}

/**
 * Render the `has` runner: a button that reports whether the given path is defined.
 *
 * @param props - The component props.
 * @param props.path - The dot-path to check.
 */
export function HasRunner({ path }: HasRunnerProps) {
  const mutation = useMutation({ mutationFn: getAccessHas })

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" size="sm" onClick={() => mutation.mutate(path)} className="w-fit">
        Run has(&quot;{path}&quot;)
      </Button>
      {mutation.data !== undefined && (
        <div className="flex flex-col gap-1">
          <Badge variant={mutation.data.present ? 'default' : 'secondary'}>
            {mutation.data.present ? 'present' : 'absent'}
          </Badge>
          {path === OPTIONAL_LEAF_PATH && !mutation.data.present && (
            <p className="text-xs text-[rgba(255,255,255,0.45)]">
              mail.replyTo is this app&apos;s one optional leaf; left unset in .env.example, so
              `has()` reports it absent rather than resolving a falsy placeholder.
            </p>
          )}
        </div>
      )}
      {mutation.isError && (
        <p className="text-sm text-[rgba(255,120,120,0.8)]">unable to check this path</p>
      )}
    </div>
  )
}
