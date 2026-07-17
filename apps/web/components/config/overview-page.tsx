/**
 * @fileoverview The Overview page's data composition: the health strip, the
 * masked configuration tree, the masking honest-boundary callout, and the
 * environment table. Every value is fetched live from apps/api via TanStack
 * Query; nothing here is derived from a bundled or hardcoded copy.
 * @layer components/config
 */

'use client'

import { useQuery } from '@tanstack/react-query'

import { ConfigTree } from '@/components/config/config-tree'
import { EnvTable } from '@/components/config/env-table'
import { MaskingNote } from '@/components/config/masking-note'
import { MetricTiles } from '@/components/config/metric-tiles'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getConfigMeta, getConfigTree, getHealth, getMapping } from '@/lib/api-client'

/** Poll interval for the Overview page's live queries, in milliseconds. */
const OVERVIEW_POLL_INTERVAL_MS = 15_000

/** Render the Overview page: health strip, masked tree, and environment table. */
export function OverviewPage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    refetchInterval: OVERVIEW_POLL_INTERVAL_MS,
  })
  const meta = useQuery({
    queryKey: ['config', 'meta'],
    queryFn: getConfigMeta,
    refetchInterval: OVERVIEW_POLL_INTERVAL_MS,
  })
  const tree = useQuery({
    queryKey: ['config', 'tree'],
    queryFn: getConfigTree,
    refetchInterval: OVERVIEW_POLL_INTERVAL_MS,
  })
  const mapping = useQuery({
    queryKey: ['config', 'mapping'],
    queryFn: getMapping,
    refetchInterval: OVERVIEW_POLL_INTERVAL_MS,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-semibold text-[rgba(255,255,255,0.9)]">Overview</h1>
        <p className="text-sm text-[rgba(255,255,255,0.5)]">
          The live, validated configuration this instance booted with.
        </p>
      </div>

      <MetricTiles
        status={health.isError ? 'down' : health.data?.status}
        validationDurationMs={meta.data?.validationDurationMs}
        namespaceCount={meta.data?.namespaces.length}
        leafCount={meta.data?.leafCount}
        strict={meta.data?.strict}
      />

      <MaskingNote />

      <Card>
        <CardHeader>
          <CardTitle>Configuration tree</CardTitle>
        </CardHeader>
        <CardContent>
          {tree.data !== undefined ? (
            <ConfigTree tree={tree.data} />
          ) : (
            <p className="text-sm text-[rgba(255,255,255,0.4)]">
              {tree.isError ? 'unable to load the configuration tree' : 'loading…'}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Environment variables</CardTitle>
        </CardHeader>
        <CardContent>
          {mapping.data !== undefined ? (
            <EnvTable rows={mapping.data} />
          ) : (
            <p className="text-sm text-[rgba(255,255,255,0.4)]">
              {mapping.isError ? 'unable to load the mapping table' : 'loading…'}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
