/**
 * @fileoverview The Composition page: the two module-wiring demonstrations that
 * have no place on the configuration-reading pages — a sibling module fed from
 * validated configuration alongside the `BYMAX_CONFIG` token, and a second,
 * module-local registration with its own schema.
 * @layer app
 */

'use client'

import { useQuery } from '@tanstack/react-query'

import { DownstreamCard } from '@/components/composition/downstream-card'
import { ScopedCard } from '@/components/composition/scoped-card'
import { getDownstreamOptions, getScopedInfo } from '@/lib/api-client'

/** The `/dashboard/composition` route: downstream wiring and the scoped registration. */
export default function CompositionPage() {
  const downstream = useQuery({
    queryKey: ['downstream', 'options'],
    queryFn: getDownstreamOptions,
  })
  const scoped = useQuery({ queryKey: ['scoped', 'info'], queryFn: getScopedInfo })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">
          Composition
        </h1>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          How other modules receive the validated configuration: by injected options, by the raw
          token, and through a registration scoped to a single feature.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <DownstreamCard view={downstream.data} isError={downstream.isError} />
        <ScopedCard view={scoped.data} isError={scoped.isError} />
      </div>
    </div>
  )
}
