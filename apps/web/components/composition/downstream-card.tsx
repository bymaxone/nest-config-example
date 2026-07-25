/**
 * @fileoverview Renders `GET /downstream/options`: the options a sibling
 * library resolved from validated configuration through its own factory, and
 * the proof that the root injected via the library's `BYMAX_CONFIG` token is
 * the identical frozen reference `ConfigService.getAll()` returns.
 * @layer components/composition
 */

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DetailList } from '@/components/composition/detail-list'
import type { DownstreamOptionsView } from '@/lib/api-client'

interface DownstreamCardProps {
  /** The composition view, or `undefined` while the query is loading. */
  readonly view: DownstreamOptionsView | undefined
  /** Whether the query failed. */
  readonly isError: boolean
}

/**
 * Render the downstream composition card.
 *
 * @param props - The component props.
 * @param props.view - The resolved composition view.
 * @param props.isError - Whether the query failed.
 */
export function DownstreamCard({ view, isError }: DownstreamCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Downstream composition</CardTitle>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          A sibling module receives its options from the validated configuration through a factory,
          while a second provider injects the frozen root directly via the library&apos;s{' '}
          <code className="font-mono text-[rgba(255,255,255,0.7)]">BYMAX_CONFIG</code> token.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isError && (
          <p className="text-sm text-[rgba(255,120,120,0.8)]">
            Unable to load the downstream composition view.
          </p>
        )}

        {view !== undefined && (
          <>
            <section className="flex flex-col gap-2">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[rgba(255,255,255,0.4)]">
                Sibling library options
              </h3>
              <DetailList
                rows={[
                  { term: 'url', value: view.fakeLib.url },
                  { term: 'namespace', value: view.fakeLib.namespace },
                  { term: 'ttlSeconds', value: view.fakeLib.ttlSeconds },
                ]}
              />
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[rgba(255,255,255,0.4)]">
                BYMAX_CONFIG token
              </h3>
              <DetailList
                rows={[
                  { term: 'namespaceCount', value: view.rawConfigToken.namespaceCount },
                  {
                    term: 'sameReferenceAsConfigService',
                    value: (
                      <Badge
                        variant={
                          view.rawConfigToken.sameReferenceAsConfigService
                            ? 'default'
                            : 'destructive'
                        }
                      >
                        {String(view.rawConfigToken.sameReferenceAsConfigService)}
                      </Badge>
                    ),
                  },
                ]}
              />
            </section>
          </>
        )}
      </CardContent>
    </Card>
  )
}
