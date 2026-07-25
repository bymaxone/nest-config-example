/**
 * @fileoverview Renders `GET /scoped/info`: the values a second, module-local
 * registration of the configuration module resolves from its own schema,
 * independent of the application-wide registration the rest of the dashboard
 * reads.
 * @layer components/composition
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DetailList } from '@/components/composition/detail-list'
import type { ScopedInfoView } from '@/lib/api-client'

interface ScopedCardProps {
  /** The scoped registration's values, or `undefined` while the query is loading. */
  readonly view: ScopedInfoView | undefined
  /** Whether the query failed. */
  readonly isError: boolean
}

/**
 * Render the scoped registration card.
 *
 * @param props - The component props.
 * @param props.view - The scoped registration's resolved values.
 * @param props.isError - Whether the query failed.
 */
export function ScopedCard({ view, isError }: ScopedCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Scoped registration</CardTitle>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          A feature module registers the configuration module again with a non-global scope and its
          own schema. Both registrations share the same class token, so this module resolves its own
          binding rather than the application-wide one.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isError && (
          <p className="text-sm text-[rgba(255,120,120,0.8)]">
            Unable to load the scoped registration view.
          </p>
        )}

        {view !== undefined && (
          <DetailList
            rows={[
              { term: 'scopedDemo.label', value: view.label },
              { term: 'scopedDemo.ttlSeconds', value: view.ttlSeconds },
            ]}
          />
        )}
      </CardContent>
    </Card>
  )
}
